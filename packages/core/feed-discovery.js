// WHATWG feed autodiscovery: named MIME types on HTML link[rel~=alternate].
// No network access, guessing paths, or claims about feed availability.
import {parse} from 'parse5';

export const FEED_DISCOVERY_LIMITS=Object.freeze({htmlChars:5_000_000,nodes:100_000,declarations:50,urlChars:4096,titleChars:256});
const ns='http://www.w3.org/1999/xhtml';
const attr=(node,key)=>node.attrs?.find(a=>a.name===key)?.value;
const trim=value=>String(value??'').replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g,'');
const resolveHttp=(value,base)=>{
  if(!trim(value))return null;
  try{
    const url=new URL(value,base);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return null;
    url.hash='';
    return url.href;
  }catch{return null;}
};
export function discoverFeeds(html,pageUrl,{limits=FEED_DISCOVERY_LIMITS,getRoot=()=>parse(html)}={}){
  const report={schemaVersion:1,scope:'initial-html-feed-autodiscovery',status:'unverified',feeds:[],invalidDeclarations:0,duplicateDeclarations:0,networkChecked:false};
  const page=resolveHttp(pageUrl);
  if(!page)return {...report,reason:'page-url-unavailable'};
  if(typeof html!=='string')return {...report,reason:'initial-html-unavailable'};
  if(html.length>limits.htmlChars)return {...report,reason:'initial-html-limit'};
  const root=getRoot(),stack=[root],declarations=[];
  let nodes=0,base=page,baseSeen=false;
  while(stack.length){
    const node=stack.pop();
    if(++nodes>limits.nodes)return {...report,reason:'initial-node-limit'};
    if(node.namespaceURI===ns){
      if(node.tagName==='base'&&!baseSeen&&attr(node,'href')!==undefined){
        baseSeen=true;
        try{base=new URL(attr(node,'href'),page).href;}catch{base=page;}
      }
      if(node.tagName==='link'&&trim(attr(node,'rel')).toLowerCase().split(/[\t\n\f\r ]+/).includes('alternate')){
        const mime=trim(attr(node,'type')).toLowerCase();
        if(mime==='application/rss+xml'||mime==='application/atom+xml'){
          if(declarations.length>=limits.declarations)return {...report,reason:'declaration-limit'};
          declarations.push({mime,href:attr(node,'href'),title:attr(node,'title')});
        }
      }
    }
    const children=node.childNodes||[];
    for(let i=children.length-1;i>=0;i--)stack.push(children[i]);
  }
  const seen=new Set();
  for(const entry of declarations){
    const url=resolveHttp(entry.href,base);
    if(!url||url.length>limits.urlChars){report.invalidDeclarations++;continue;}
    const key=entry.mime+'\n'+url;
    if(seen.has(key)){report.duplicateDeclarations++;continue;}
    seen.add(key);
    report.feeds.push({format:entry.mime==='application/rss+xml'?'rss':'atom',url,title:trim(entry.title).slice(0,limits.titleChars),sameOrigin:new URL(url).origin===new URL(page).origin});
  }
  report.status=report.invalidDeclarations?'partial':report.feeds.length?'discovered':'not-declared';
  return report;
}
