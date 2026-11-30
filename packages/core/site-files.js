import {gunzipSync} from 'node:zlib';
import {SaxesParser} from 'saxes';
import {marked} from 'marked';
import {userAgent} from './user-agent.js';

export const FILE_LIMITS = {bytes: 2 * 1024 * 1024, timeoutMs: 8000, files: 6, depth: 1, redirects: 5};
const absoluteHttp = value => {
  try { const u = new URL(value); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href : null; }
  catch { return null; }
};
export async function fetchSiteFile(requestedUrl, origin, fetcher = fetch) {
  let url = absoluteHttp(requestedUrl);
  if (!url || new URL(url).origin !== origin) return {url: requestedUrl, state: 'unknown', reason: 'OUTSIDE_ORIGIN'};
  const signal = AbortSignal.timeout(FILE_LIMITS.timeoutMs);
  try {
    for (let hop = 0; hop <= FILE_LIMITS.redirects; hop++) {
      const response = await fetcher(url, {redirect: 'manual', signal,
        headers: {'User-Agent': userAgent('site-files'), Accept: 'application/xml,text/plain,text/markdown,*/*;q=0.1'}});
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location');
        await response.body?.cancel();
        if (!location) return {url, state: 'unknown', reason: 'REDIRECT_WITHOUT_LOCATION'};
        const next = new URL(location, url);
        if (next.origin !== origin || next.username || next.password) return {url, state: 'unknown', reason: 'OUTSIDE_ORIGIN'};
        url = next.href; continue;
      }
      if ([404, 410].includes(response.status)) { await response.body?.cancel(); return {url, state: 'absent', status: response.status}; }
      if (response.status !== 200) { await response.body?.cancel(); return {url, state: 'unknown', status: response.status, reason: `HTTP_${response.status}`}; }
      const chunks = []; let size = 0;
      for await (const chunk of response.body || []) {
        size += chunk.byteLength;
        if (size > FILE_LIMITS.bytes) return {url, state: 'unknown', reason: 'TOOL_SIZE_LIMIT'};
        chunks.push(chunk);
      }
      let bytes = Buffer.concat(chunks);
      if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes, {maxOutputLength: FILE_LIMITS.bytes});
      const body = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
      const contentType = response.headers.get('content-type') || '';
      if (/text\/html/i.test(contentType) || /^\s*<(?:!doctype\s+html|html)\b/i.test(body)) return {url, state: 'unknown', reason: 'HTML_OR_CHALLENGE'};
      return {url, state: 'ok', status: 200, body, bytes: bytes.length, contentType};
    }
    return {url, state: 'unknown', reason: 'REDIRECT_LIMIT'};
  } catch (error) {
    return {url, state: 'unknown', reason: error.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'};
  }
}

export function inspectRobots(body) {
  const declarations = [], issues = [];
  let group = false;
  for (const [i, raw] of body.replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const match = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!match) { issues.push({line: i + 1, code: 'MALFORMED_LINE', value: line}); continue; }
    const key = match[1].toLowerCase(), value = match[2].trim();
    if (key === 'user-agent') { group = !!value; if (!value) issues.push({line: i + 1, code: 'EMPTY_USER_AGENT', value}); }
    else if (key === 'license') continue; // Extension metadata; never an access rule.
    else if (key === 'sitemap') {
      declarations.push({line: i + 1, value, url: absoluteHttp(value)});
      if (!absoluteHttp(value)) issues.push({line: i + 1, code: 'SITEMAP_NOT_ABSOLUTE_HTTP_URL', value});
    } else if (['allow', 'disallow'].includes(key)) {
      if (!group) issues.push({line: i + 1, code: 'RULE_WITHOUT_USER_AGENT', value: line});
      if (value && !value.startsWith('/')) issues.push({line: i + 1, code: 'PATH_WITHOUT_LEADING_SLASH', value});
    } else issues.push({line: i + 1, code: ['noindex', 'crawl-delay', 'host'].includes(key) ? 'NOT_SUPPORTED_BY_GOOGLE' : 'UNRECOGNIZED_FIELD', value: line});
  }
  return {declarations, issues};
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return false;
  const [year, month, day] = value.slice(0,10).split('-').map(Number);
  const days = [31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31,30,31,30,31,31,30,31,30,31];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month-1] && Number.isFinite(Date.parse(value));
}

export function inspectSitemap(body, pageUrl) {
  const namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9';
  const issues = [], entries = []; let root, current, capture, content = '', error, depth = 0;
  if (/<!DOCTYPE|<!ENTITY/i.test(body)) return {kind: 'unknown', issues: [{code: 'DTD_OR_ENTITY_UNSUPPORTED'}], entries: [], state: 'unknown'};
  const parser = new SaxesParser({xmlns: true});
  parser.on('error', e => { error = e.message; });
  parser.on('opentag', node => {
    depth++;
    if (depth === 1) root = node;
    const expected = root?.local === 'urlset' ? 'url' : 'sitemap';
    if (depth === 2 && node.local === expected && node.uri === namespace) current = {locs: [], line: parser.line};
    if (depth === 3 && current && node.uri === namespace && ['loc', 'lastmod'].includes(node.local)) { capture = node.local; content = ''; }
  });
  parser.on('text', value => { if (capture && depth === 3) content += value; });
  parser.on('cdata', value => { if (capture && depth === 3) content += value; });
  parser.on('closetag', node => {
    if (depth === 3 && capture === node.local) {
      if (capture === 'loc') current.locs.push(content.trim()); else current.lastmod = content.trim();
      capture = null;
    }
    if (depth === 2 && current) { entries.push(current); current = null; }
    depth--;
  });
  try { parser.write(body).close(); } catch (e) { error = e.message; }
  if (error) return {kind: 'unknown', state: 'invalid', issues: [{code: 'INVALID_XML', value: error}], entries: []};
  if (!root || !['urlset', 'sitemapindex'].includes(root.local) || root.uri !== namespace) return {
    kind: root?.local || 'unknown', state: 'unknown', issues: [{code: 'UNSUPPORTED_ROOT_OR_NAMESPACE', value: root?.name}], entries: []};
  if (entries.length > 50000) issues.push({code: 'TOO_MANY_ENTRIES', value: entries.length});
  if (!entries.length) issues.push({code: 'EMPTY_SITEMAP'});
  const seen = new Set();
  for (const entry of entries) {
    if (entry.locs.length !== 1) issues.push({code: 'EXPECTED_ONE_LOC', line: entry.line, value: entry.locs.length});
    const raw = entry.locs[0], url = absoluteHttp(raw);
    entry.url = url;
    if (!url) issues.push({code: 'LOC_NOT_ABSOLUTE_HTTP_URL', line: entry.line, value: raw});
    else {
      if (new URL(url).hash) issues.push({code: 'LOC_HAS_FRAGMENT', line: entry.line, value: url});
      if (seen.has(url)) issues.push({code: 'DUPLICATE_LOC', line: entry.line, value: url});
      seen.add(url);
    }
    if (entry.lastmod && !validDate(entry.lastmod)) {
      issues.push({code: 'INVALID_LASTMOD_FORMAT', line: entry.line, value: entry.lastmod});
    }
  }
  return {kind: root.local, state: 'parsed', entries, issues, pageListed: seen.has(pageUrl.split('#')[0])};
}

export function inspectLlms(body, url) {
  const tokens = marked.lexer(body.replace(/^\uFEFF/, ''));
  const headings = tokens.filter(t => t.type === 'heading');
  const first = tokens.find(t => t.type !== 'space');
  const links = []; const issues = [];
  marked.walkTokens(tokens, t => {
    if (t.type === 'link') {
      let resolved;
      try { resolved = absoluteHttp(new URL(t.href, url).href); } catch { /* invalid URL */ }
      links.push({text: t.text, target: t.href, url: resolved});
      if (!resolved) issues.push({code: 'LINK_NOT_HTTP_URL', value: t.href});
    }
  });
  if (first?.type !== 'heading' || first.depth !== 1 || !first.text.trim()) issues.push({code: 'MISSING_LEADING_H1'});
  if (headings.filter(t => t.depth === 1).length > 1) issues.push({code: 'MULTIPLE_H1'});
  return {title: first?.type === 'heading' ? first.text : '', headings: headings.length, links, issues};
}

export function nativeLlmsFile(pageUrl, artifact) {
  const url = new URL('/llms.txt', pageUrl).href;
  const {status, content, headers} = artifact;
  if (status === 404 || status === 410) return {url, state: 'absent'};
  if (status !== 200 || typeof content !== 'string') return {url, state: 'unknown', reason: status ? `HTTP_${status}` : 'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'};
  if (Buffer.byteLength(content) > FILE_LIMITS.bytes) return {url, state: 'unknown', reason: 'TOOL_SIZE_LIMIT'};
  const mime = Object.entries(headers || {}).find(([name]) => name.toLowerCase() === 'content-type')?.[1];
  if (/text\/html/i.test(mime || '') || /^\s*<(?:!doctype\s+html|html)\b/i.test(content)) return {url, state: 'unknown', reason: 'HTML_OR_CHALLENGE'};
  return {url, state: 'ok', inspection: inspectLlms(content, url)};
}

export async function collectSiteFiles(pageUrl, robots, fetcher = fetch, {includeLlms = true} = {}) {
  const origin = new URL(pageUrl).origin;
  const robotInspection = robots.state === 'ok' ? inspectRobots(robots.body) : {declarations: [], issues: []};
  const queue = [...robotInspection.declarations.filter(d => d.url).map(d => ({url: d.url, depth: 0, source: 'robots.txt'})),
    ...['/sitemap.xml', '/sitemaps.xml'].map(path => ({url: origin + path, depth: 0, source: 'conventional-path'}))];
  const sitemaps = [], skipped = [], seen = new Set(); let fetched = 0;
  const llmsPromise = includeLlms ? fetchSiteFile(origin + '/llms.txt', origin, fetcher) : null;
  while (queue.length) {
    const item = queue.shift();
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    if (new URL(item.url).origin !== origin || fetched >= FILE_LIMITS.files || item.depth > FILE_LIMITS.depth) {
      skipped.push({...item, reason: new URL(item.url).origin !== origin ? 'OUTSIDE_ORIGIN' : 'TOOL_CRAWL_LIMIT'}); continue;
    }
    fetched++;
    const file = await fetchSiteFile(item.url, origin, fetcher);
    const inspection = file.state === 'ok' ? inspectSitemap(file.body, pageUrl) : undefined;
    sitemaps.push({...item, ...file, body: undefined, inspection});
    if (inspection?.kind === 'sitemapindex') for (const e of inspection.entries) if (e.url) queue.push({url: e.url, depth: item.depth + 1, source: item.url});
  }
  const llms = await llmsPromise;
  return {robots: robotInspection, sitemaps, skipped, limits: FILE_LIMITS,
    llms: llms && {...llms, body: undefined, inspection: llms.state === 'ok' ? inspectLlms(llms.body, llms.url) : undefined}};
}
