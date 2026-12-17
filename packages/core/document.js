export * from './document-model.js';

export function location(node) {
  const line = node?.sourceCodeLocation?.startLine;
  return `${node?.tagName || 'document'}${line ? ` — ligne ${line} du HTML initial` : ''}`;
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
