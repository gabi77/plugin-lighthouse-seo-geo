import {parse} from 'parse5';

export const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
export const text = node => node.nodeName === '#text' ? node.value :
  (node.childNodes || []).filter(n => !['script', 'style', 'template', 'noscript'].includes(n.tagName))
    .map(text).join(' ');
export const clean = value => String(value ?? '').replace(/\s+/gu, ' ').trim();

// Cache sibling positions for immutable parsed documents, without retaining nodes.
const siblingPositions = new WeakMap();
function siblingPosition(node) {
  const parent = node.parentNode;
  if (!parent) return 0;
  if (!siblingPositions.has(parent)) {
    const positions = new WeakMap();
    const counts = new Map();
    for (const child of parent.childNodes || []) {
      if (!child.tagName) continue;
      const count = (counts.get(child.tagName) || 0) + 1;
      counts.set(child.tagName, count);
      positions.set(child, count);
    }
    siblingPositions.set(parent, positions);
  }
  return siblingPositions.get(parent).get(node) || 0;
}

// Shared structural evidence from the parsed initial document.
export function elementEvidence(node) {
  const parts=[];
  for(let n=node;n?.tagName;n=n.parentNode){
    const index=siblingPosition(n);
    parts.unshift(n.tagName+(index>0?':nth-of-type('+index+')':''));
  }
  return {tagName:node?.tagName ?? null, selector:parts.join(' > ') || null, line:node?.sourceCodeLocation?.startLine??null};
}

// Produce the same normalized prefix as clean(text(node)), stopping as soon
// as one additional non-whitespace code point proves truncation.
const excludedExcerptTags = new Set(['script','style','template','noscript']);
export function boundedTextExcerpt(node, limit=240) {
  if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError('Invalid excerpt limit');
  const chars=[];
  let pendingSpace=false;
  const stack=[{node,index:0}];
  while(stack.length){
    const frame=stack.at(-1);
    if(frame.node.nodeName === '#text'){
      stack.pop();
      for(const ch of frame.node.value){
        if(/\s/u.test(ch)){
          if(chars.length)pendingSpace=true;
          continue;
        }
        if(pendingSpace){
          if(chars.length===limit)return {textExcerpt:chars.join(''),excerptTruncated:true};
          chars.push(' ');
          pendingSpace=false;
        }
        if(chars.length===limit)return {textExcerpt:chars.join(''),excerptTruncated:true};
        chars.push(ch);
      }
      continue;
    }
    const children=frame.node.childNodes || [];
    if(frame.index===children.length){stack.pop();continue;}
    const child=children[frame.index++];
    if(excludedExcerptTags.has(child.tagName))continue;
    // text() joins included child results with spaces, even empty results.
    if(chars.length)pendingSpace=true;
    stack.push({node:child,index:0});
  }
  return {textExcerpt:chars.join(''),excerptTruncated:false};
}

// Bounded plain-text evidence, not a rendered visibility claim.
export function snippetEvidence(node) {
  return {directive:'data-nosnippet', ...elementEvidence(node), ...boundedTextExcerpt(node)};
}

export function documentModel(html, url) {
  const root = parse(html, {sourceCodeLocationInfo: true});
  const nodes = [];
  const tags = new Map();
  const walk = node => {
    if (node.tagName) {
      nodes.push(node);
      if (!tags.has(node.tagName)) tags.set(node.tagName, []);
      tags.get(node.tagName).push(node);
    }
    for (const child of node.childNodes || []) walk(child);
  };
  walk(root);
  const all = tag => (tags.get(tag) || []).slice();
  const base = all('base').find(n => attr(n, 'href') !== undefined);
  const resolve = (value, against = url) => {
    try { return new URL(value, against).href; } catch { return null; }
  };
  const baseUrl = base ? resolve(attr(base, 'href')) || url : url;
  const metas = all('meta').map(n => ({name: (attr(n, 'name') || '').toLowerCase(),
    content: attr(n, 'content') || '', node: n}));
  const links = all('link').map(n => ({rel: (attr(n, 'rel') || '').toLowerCase().split(/\s+/),
    href: attr(n, 'href') || '', hreflang: attr(n, 'hreflang'), node: n}));
  const json = all('script').filter(n => (attr(n, 'type') || '').trim().toLowerCase() === 'application/ld+json')
    .map(n => {
      const source = (n.childNodes || []).map(c => c.value || '').join('');
      try { return {value: JSON.parse(source), node: n}; }
      catch (e) { return {error: e.message, node: n}; }
    });
  const entities = [];
  const entityRecords = [];
  const definitions = new Map();
  const supportedContext = c => typeof c === 'string' && /^https?:\/\/schema\.org\/?$/.test(c) ||
    !!c && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).length === 1 &&
    typeof c['@vocab'] === 'string' && /^https?:\/\/schema\.org\/?$/.test(c['@vocab']);
  const visit = (value, path, node, schemaContext = false) => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) return value.forEach((v, i) => visit(v, `${path}[${i}]`, node, schemaContext));
    if (Object.hasOwn(value, '@context')) schemaContext = supportedContext(value['@context']);
    const record = {value, path, node, schemaContext};
    if (value['@id'] && Object.keys(value).some(k => k !== '@id' && k !== '@context')) {
      const id = resolve(value['@id'], baseUrl);
      const existing = definitions.get(id);
      definitions.set(id, existing === undefined ? record : null);
    }
    if (value['@type']) { entities.push(value); entityRecords.push(record); }
    for (const [key, child] of Object.entries(value)) if (key !== '@context') visit(child, `${path}.${key}`, node, schemaContext);
  };
  json.forEach((j, i) => { if (!j.error) visit(j.value, `JSON-LD[${i}]$`, j.node); });
  const dereference = value => {
    if (!value || typeof value !== 'object' || !value['@id']) return value;
    const id = resolve(value['@id'], baseUrl);
    const definition = definitions.get(id);
    return definition ? {...definition.value, ...value} : value;
  };
  const head = all('head')[0];
  const titles = all('title').filter(node => node.parentNode === head && node.namespaceURI === 'http://www.w3.org/1999/xhtml');
  return {root, nodes, all, titles, metas, links, json, entities, entityRecords, dereference, url, baseUrl,
    resolve: value => resolve(value, baseUrl),
    bodyText: clean(text(all('body')[0] || root))};
}

// The URL artifact is shared by localized audit wrappers for this navigation.
const models = new WeakMap();
export function modelForAudit({MainDocumentContent, URL}) {
  const cached = models.get(URL);
  if (cached && cached.html === MainDocumentContent && cached.url === URL.finalDisplayedUrl) return cached.model;
  const model = documentModel(MainDocumentContent, URL.finalDisplayedUrl);
  models.set(URL, {html: MainDocumentContent, url: URL.finalDisplayedUrl, model});
  return model;
}

export function location(node) {
  const line = node?.sourceCodeLocation?.startLine;
  return `${node?.tagName || 'document'}${line ? ` — ligne ${line} du HTML initial` : ''}`;
}

export function types(entity) {
  return [].concat(entity['@type'] || []).map(t => String(t).replace(/^https?:\/\/schema.org\//, ''));
}

// Preserve agent scoping; a GPTBot-only header must not block Googlebot.
export function directives(model, headers = []) {
  const values = model.metas.filter(m => ['robots', 'googlebot', 'bingbot'].includes(m.name))
    .map(m => ({agent: m.name === 'robots' ? '*' : m.name, value: m.content, origin: location(m.node)}));
  for (const h of headers.filter(h => h.name.toLowerCase() === 'x-robots-tag')) {
    let agent = '*';
    for (const part of h.value.split(',')) {
      const match = part.trim().match(/^([\w*-]+)\s*:\s*(.*)$/);
      if (match && !['max-snippet', 'max-image-preview', 'max-video-preview', 'unavailable_after'].includes(match[1].toLowerCase())) {
        agent = match[1].toLowerCase();
        values.push({agent, value: match[2], origin: 'X-Robots-Tag'});
      } else values.push({agent, value: part.trim(), origin: 'X-Robots-Tag'});
    }
  }
  return values.map(v => ({...v, tokens: v.value.toLowerCase().split(/[\s,]+/).filter(Boolean)}));
}
