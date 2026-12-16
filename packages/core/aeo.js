// Initial HTML evidence only. No ranking or semantic quality verdict.
import {parseFragment} from 'parse5';
import {attr, clean, types, elementEvidence} from './document.js';

const excluded = new Set(['head','script','style','template','noscript','nav','footer','aside']);
const isHidden = node => excluded.has(node.tagName) || attr(node,'hidden') !== undefined ||
  attr(node,'aria-hidden') === 'true' || ['navigation','contentinfo','complementary'].includes(attr(node,'role')) ||
  /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:!important\s*)?(?:;|$)/i.test(attr(node,'style') || '');
const allowed = node => { for(let n=node;n;n=n.parentNode) if(isHidden(n)) return false; return true; };
const text = node => isHidden(node) ? '' : node.nodeName === '#text' ? node.value :
  (node.childNodes || []).map(text).join(' ');
const normalized = value => clean(value).normalize('NFKC').toLowerCase();
const containsPassage = (haystack,needle) => {
  const word = c => /[\p{L}\p{N}\p{M}]/u.test(c || '');
  for(let i=haystack.indexOf(needle);i!==-1;i=haystack.indexOf(needle,i+1)){
    const end=i+needle.length;
    if((!word(needle[0])||!word(haystack[i-1]))&&(!word(needle.at(-1))||!word(haystack[end])))return true;
  }
  return false;
};
const schemaText = value => typeof value === 'string' ? clean(text(parseFragment(value))) : '';
const heading = node => /^h[1-6]$/.test(node.tagName || '');
const blocks = new Set(['p','li','dd','blockquote','pre','td','th','div','section','article']);
const nested = node => (node.childNodes || []).some(n=>blocks.has(n.tagName) || heading(n) || nested(n));
const root = m => {
  const mains=m.all('main').filter(allowed);
  return mains.length===1 ? mains[0] : m.all('body')[0];
};
const entries = value => Array.isArray(value) ? value : value == null ? [] : [value];
const MAX_ITEMS = 200;
const MAX_NODES = 20000;
const MAX_TEXT = 200000;
export function questionSections(m) {
  const tokens = [];
  let visited=0, characters=0, truncated=false;
  function walk(node) {
    if (!node || isHidden(node) || truncated) return;
    if (++visited>MAX_NODES) {truncated=true;return;}
    if (heading(node) || ['summary','dt'].includes(node.tagName) || (blocks.has(node.tagName) && !nested(node))) {
      const value=clean(text(node));
      characters+=value.length;
      if(characters>MAX_TEXT){truncated=true;return;}
      tokens.push({node,value});
      return;
    }
    for(const child of node.childNodes||[]) walk(child);
  }
  walk(root(m));
  const sections=[];
  const within = (node,parent) => {for(let n=node;n;n=n.parentNode) if(n===parent)return true;return false;};
  for(let i=0;i<tokens.length;i++){
    const {node,value}=tokens[i];
    if(!value || !(heading(node) || ['summary','dt'].includes(node.tagName)))continue;
    if(!/[?？]\s*$/u.test(value) && !['summary','dt'].includes(node.tagName))continue;
    // Summary and dt are only candidates; they need not represent real questions.
    if(!/[?？]\s*$/u.test(value))continue;
    if(sections.length>=MAX_ITEMS){truncated=true;break;}
    const responses=[];
    for(let k=i+1;k<tokens.length;k++){
      const next=tokens[k];
      if(!within(next.node,node.parentNode))break;
      if(node.tagName==='summary'&&!within(next.node,node.parentNode))break;
      if(node.tagName==='dt'&&!within(next.node,node.parentNode))break;
      if(heading(next.node)||['summary','dt'].includes(next.node.tagName))break;
      if(next.value)responses.push(next.value);
    }
    sections.push({question:value,selector:elementEvidence(node).selector,line:node.sourceCodeLocation?.startLine??null,answer:clean(responses.join(' '))});
  }
  return {sections,truncated};
}
// Cache only within the immutable document model's lifetime. Public extraction
// remains independent; cached results are copied before exposing them to callers.
const sectionCache = new WeakMap();
export function sharedQuestionSections(m) {
  if (!sectionCache.has(m)) sectionCache.set(m,questionSections(m));
  return structuredClone(sectionCache.get(m));
}

export function questionMarkup(m,type,sections=sharedQuestionSections(m)) {
  const pages=m.entityRecords.filter(r=>types(r.value).includes(type));
  const result={declared:pages.length,items:[],truncated:sections.truncated,unverified:0};
  const byQuestion=new Map();
  for(const section of sections.sections){
    const key=normalized(section.question);
    if(!byQuestion.has(key))byQuestion.set(key,[]);
    byQuestion.get(key).push(section);
  }
  const add=item=>{if(result.items.length<MAX_ITEMS)result.items.push(item);else result.truncated=true;};
  let examined=0;
  pageLoop: for(const record of pages){
    if(++examined>MAX_ITEMS){result.truncated=true;break;}
    if(!record.schemaContext){result.unverified++;continue;}
    const questions=entries(record.value.mainEntity);
    if(!questions.length){result.unverified++;continue;}
    for(const raw of questions){
      if(++examined>MAX_ITEMS){result.truncated=true;break pageLoop;}
      const q=m.dereference(raw);
      if(!q||!types(q).includes('Question')){result.unverified++;continue;}
      const question=schemaText(q.name);
      const answers=entries(q.acceptedAnswer).map(a=>['acceptedAnswer',a]);
      if(type==='QAPage')answers.push(...entries(q.suggestedAnswer).map(a=>['suggestedAnswer',a]));
      if(!question||!answers.length){result.unverified++;continue;}
      const matches=byQuestion.get(normalized(question))||[];
      for(const [kind,rawAnswer] of answers){
        if(++examined>MAX_ITEMS){result.truncated=true;break pageLoop;}
        const a=m.dereference(rawAnswer);
        const answer=a&&types(a).includes('Answer')?schemaText(a.text):'';
        if(!answer){result.unverified++;continue;}
        // Require an exact normalized passage within an unambiguous local section,
        // not an unrelated passage elsewhere. No match is not proof of inconsistency.
        const match=matches.length===1 && containsPassage(normalized(matches[0].answer),normalized(answer));
        add({question,kind,answer,matched:match,ambiguous:matches.length>1,selector:matches.length===1?matches[0].selector:null,line:matches.length===1?matches[0].line:null});
      }
    }
  }
  return result;
}
