import {parse} from 'parse5';

export const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
export const text = node => node.nodeName === '#text' ? node.value :
  (node.childNodes || []).filter(n => !['script', 'style', 'template', 'noscript'].includes(n.tagName))
    .map(text).join(' ');
export const clean = value => String(value ?? '').replace(/\s+/gu, ' ').trim();

export function documentModel(html, url) {
  const root = parse(html, {sourceCodeLocationInfo: true});
  const nodes = [];
  const walk = node => {
    if (node.tagName) nodes.push(node);
    for (const child of node.childNodes || []) walk(child);
  };
  walk(root);
  const all = tag => nodes.filter(n => n.tagName === tag);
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
  const visit = value => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) return value.forEach(visit);
    if (value['@type']) entities.push(value);
    Object.values(value).forEach(visit);
  };
  json.filter(j => !j.error).forEach(j => visit(j.value));
  return {root, nodes, all, metas, links, json, entities, url, baseUrl,
    resolve: value => resolve(value, baseUrl),
    bodyText: clean(text(all('body')[0] || root))};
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
