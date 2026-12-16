import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchRobots,robotDecisions} from '../packages/core/robots.js';
import {SitemapFiles, RobotsFile} from '../gatherers/site-files-implementation.js';
import {SitemapFiles as SitemapFilesEn} from '../gatherers/en/site-files-implementation.js';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {nativeLlmsFile, inspectRobots, inspectSitemap, inspectLlms, fetchSiteFile, fetchSitemap, collectSiteFiles, normalizeUrl, childPriority, FILE_LIMITS, GOOGLE_SITEMAP_LIMITS} from '../packages/core/site-files.js';
const page = 'https://example.com/page';
const xml = content => `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${content}</urlset>`;
const entry = (url, rest = '') => `<url><loc>${url}</loc>${rest}</url>`;
test('robots diagnostics preserve line numbers and distinguish Google-unsupported directives', () => {
  const r = inspectRobots('\uFEFFDisallow: /private\nUser-agent: *\nDisallow: no-slash\nCrawl-delay: 2\nSitemap: /relative.xml\nSitemap: https://example.com/map.xml\ninvalid');
  assert.deepEqual(r.issues.map(i => i.code), ['RULE_WITHOUT_USER_AGENT', 'PATH_WITHOUT_LEADING_SLASH', 'NOT_SUPPORTED_BY_GOOGLE', 'SITEMAP_NOT_ABSOLUTE_HTTP_URL', 'MALFORMED_LINE']);
  assert.equal(r.declarations[1].line, 6);
  assert.equal(r.declarations[1].url, 'https://example.com/map.xml');
});
test('sitemap XML decodes entities, accepts namespaces and compares the audited URL', () => {
  const p = inspectSitemap(xml(entry(page+'?a=1&amp;b=2','<lastmod>2024-02-29</lastmod>')), page+'?a=1&b=2');
  assert.equal(p.pageListed, true); assert.deepEqual(p.issues, []);
  const namespaced = '<s:urlset xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"><s:url><s:loc>'+page+'</s:loc></s:url></s:urlset>';
  assert.equal(inspectSitemap(namespaced,page).pageListed,true);
});
test('sitemap detects relative URLs, duplicate locs, fragments and impossible dates', () => {
  const p = inspectSitemap(xml(entry('/relative')+entry(page,'<lastmod>2025-02-29</lastmod>')+entry(page)+entry(page+'#x')+'<url><loc>'+page+'</loc><loc>'+page+'</loc></url>'),page);
  for (const code of ['LOC_NOT_ABSOLUTE_HTTP_URL','INVALID_LASTMOD_FORMAT','DUPLICATE_LOC','LOC_HAS_FRAGMENT','EXPECTED_ONE_LOC']) assert.ok(p.issues.some(i=>i.code===code),code);
});
test('malformed XML fails and unsupported formats never become a verified sitemap', () => {
  assert.equal(inspectSitemap(xml('<url>'),page).state,'invalid');
  assert.equal(inspectSitemap('<urlset/>',page).state,'unknown');
  assert.equal(inspectSitemap('<rss/>',page).state,'unknown');
  assert.equal(inspectSitemap('<!DOCTYPE foo [<!ENTITY x SYSTEM "file:///etc/passwd">]><foo/>',page).state,'unknown');
});
test('llms proposal only requires initial H1; relative links resolve without being fetched', () => {
  assert.deepEqual(inspectLlms('\uFEFF# Site\n',page).issues,[]);
  const result = inspectLlms('# Site\n\n## Pages\n- [Page](/page)\n- [Unsafe](javascript:alert)',page);
  assert.equal(result.links[0].url,page);
  assert.equal(result.issues[0].code,'LINK_NOT_HTTP_URL');
  assert.equal(inspectLlms('Intro\n\n# Site',page).issues[0].code,'MISSING_LEADING_H1');
});
test('file fetch distinguishes missing, blocked, HTML and network failures', async () => {
  for (const status of [404,410,403,429,500]) {
    const r=await fetchSiteFile(page,'https://example.com',async()=>new Response('',{status}));
    assert.equal(r.state,[404,410].includes(status)?'absent':'unknown');
  }
  assert.equal((await fetchSiteFile(page,'https://example.com',async()=>new Response('<!doctype html><html>challenge</html>'))).reason,'HTML_OR_CHALLENGE');
  assert.equal((await fetchSiteFile(page,'https://example.com',async()=>{throw new Error('offline')})).state,'unknown');
});
test('file fetch bounds redirects, byte count and gzip expansion', async () => {
  let calls=0;
  const r=await fetchSiteFile(page,'https://example.com',async()=>{calls++;return new Response(null,{status:302,headers:{location:'https://other.example/file'}})});
  assert.equal(r.reason,'OUTSIDE_ORIGIN'); assert.equal(calls,1);
  const small=xml(entry(page));
  const tiny={...FILE_LIMITS,textBytes:100};
  assert.equal((await fetchSiteFile(page,'https://example.com',async()=>new Response('x'.repeat(101)),{limits:tiny})).reason,'TOOL_SIZE_LIMIT');
  assert.equal((await fetchSiteFile(page,'https://example.com',async()=>new Response(gzipSync('x'.repeat(101))),{limits:tiny})).state,'unknown');
  assert.equal((await fetchSiteFile(page,'https://example.com',async()=>new Response(gzipSync(small)))).body,small);
});
test('discovery follows declared sitemap indexes, handles gzip, deduplicates and skips external files', async () => {
  const requests=[];
  const index = '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://example.com/child.xml.gz</loc></sitemap><sitemap><loc>https://other.example/map.xml</loc></sitemap></sitemapindex>';
  const result=await collectSiteFiles(page,{state:'ok',body:'User-agent: *\nSitemap: https://example.com/sitemap.xml'},async url=>{
    requests.push(url);
    if(url.endsWith('/sitemap.xml')) return new Response(index);
    if(url.endsWith('/child.xml.gz')) return new Response(gzipSync(xml(entry(page))));
    return new Response('',{status:404});
  });
  assert.equal(requests.filter(u=>u.endsWith('/sitemap.xml')).length,1);
  assert.ok(requests.includes('https://example.com/sitemaps.xml'));
  assert.ok(!requests.some(u=>u.includes('other.example')));
  assert.equal(result.skipped[0].reason,'OUTSIDE_ORIGIN');
  assert.equal(result.llms.state,'absent');
  assert.equal(result.sitemaps.find(s=>s.url.endsWith('.gz')).inspection.pageListed,true);
});
test('sitemap discovery respects file and depth budgets',async()=>{
  const index = '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Array.from({length:10},(_,i)=>`<sitemap><loc>https://example.com/${i}.xml</loc></sitemap>`).join('')+'</sitemapindex>';
  const r=await collectSiteFiles(page,{state:'absent'},async url=>url.endsWith('llms.txt')?new Response('',{status:404}):new Response(index));
  assert.equal(r.sitemaps.length,FILE_LIMITS.files);
  assert.ok(r.skipped.some(x=>x.reason==='TOOL_CRAWL_LIMIT'));
});

test('License is case-insensitive metadata, independent of access rules', async () => {
  const body = 'LiCeNsE: https://example.com/license';
  const artifact = await fetchRobots(page, async () => new Response(body));
  assert.equal(artifact.state, 'ok');
  assert.deepEqual(inspectRobots(body).issues, []);
  const restricted = body + '\nUser-agent: GPTBot\nDisallow: /';
  assert.deepEqual(inspectRobots(restricted).issues, []);
  assert.equal(robotDecisions({...artifact,body:restricted},page).find(d=>d.token === 'GPTBot').allowed,false);
});

test('User-Agent version follows package.json in robots.txt and site-file requests', async () => {
  const {fetchRobots: fetchRobotsEn} = await import('../packages/core/en/robots.js');
  const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')).version;
  const version = read('../package.json');
  assert.equal(read('../packages/core/package.json'), version);
  const agents = [];
  const fetcher = async (url, init) => { agents.push(init.headers['User-Agent']); return new Response('', {status: 404}); };
  await fetchRobots(page, fetcher); await fetchRobotsEn(page, fetcher); await fetchSiteFile(page, 'https://example.com', fetcher);
  assert.deepEqual(agents, [`LighthouseSeoGeoAudit/${version} (+robots-diagnostic)`, `LighthouseSeoGeoAudit/${version} (+robots-diagnostic)`,
    `LighthouseSeoGeoAudit/${version} (site-files)`]);
});

// Corps découpé en morceaux de `size` octets : simule un téléchargement réel.
const chunked = (bytes, size = 7) => new Response(new ReadableStream({start(c) {
  const buf = Buffer.from(bytes); for (let i = 0; i < buf.length; i += size) c.enqueue(buf.subarray(i, i + size)); c.close();
}}));
const origin = 'https://example.com';
const small = {...FILE_LIMITS, sitemapBytes: 1000, transferBytes: 1000};
test('Google limits are 50,000 entries and 52,428,800 uncompressed bytes per sitemap', () => {
  assert.deepEqual({...GOOGLE_SITEMAP_LIMITS}, {entries: 50000, bytes: 52428800, locLength: 2048});
  assert.equal(FILE_LIMITS.sitemapBytes, 52428800); assert.equal(FILE_LIMITS.entries, 50000);
});
test('sitemap streaming survives chunk boundaries inside tags and multibyte characters', async () => {
  const url = page + '/été';
  const r = await fetchSitemap(origin + '/sitemap.xml', origin, async () => chunked(xml(entry(page) + entry(encodeURI(url)) + entry('https://example.com/€')), 3), {pageUrl: page});
  assert.equal(r.state, 'ok'); assert.equal(r.inspection.entryCount, 3); assert.equal(r.inspection.pageListed, true);
  assert.equal(r.inspection.entries, undefined);
});
test('a gzip sitemap over the limit once decompressed is a Google finding, not a tool limit', async () => {
  const body = xml(Array.from({length: 40}, (_, i) => entry(`${page}${i}`)).join(''));
  assert.ok(body.length > small.sitemapBytes);
  const compressed = gzipSync(body); assert.ok(compressed.length < small.transferBytes);
  const r = await fetchSitemap(origin + '/sitemap.xml.gz', origin, async () => chunked(compressed, 64), {pageUrl: page, limits: small});
  assert.equal(r.state, 'ok'); assert.equal(r.gzip, true); assert.equal(r.bytes, small.sitemapBytes);
  assert.equal(r.inspection.truncated, true); assert.ok(r.inspection.entryCount > 10);
  assert.deepEqual(r.inspection.issues.map(i => i.code), ['GOOGLE_SIZE_LIMIT']);
  const plain = await fetchSitemap(origin + '/sitemap.xml', origin, async () => chunked(body, 64), {pageUrl: page, limits: small});
  assert.equal(plain.inspection.issues[0].code, 'GOOGLE_SIZE_LIMIT');
  // Coupure au milieu d'un caractère multioctet : constat Google, pas une erreur de décodage.
  const accented = xml(Array.from({length: 40}, () => entry(page + '/é')).join(''));
  for (let cut = 0; cut < 3; cut++) {
    const r2 = await fetchSitemap(origin + '/s.xml', origin, async () => chunked(accented), {pageUrl: page, limits: {...small, sitemapBytes: 1000 + cut}});
    assert.equal(r2.inspection.issues.at(-1).code, 'GOOGLE_SIZE_LIMIT');
  }
});
test('download and decompression limits stay distinct: an oversized gzip transfer is a tool limit', async () => {
  const noise = gzipSync(randomBytes(4000));
  assert.ok(noise.length > small.transferBytes);
  const r = await fetchSitemap(origin + '/sitemap.xml.gz', origin, async () => chunked(noise, 100), {pageUrl: page, limits: small});
  assert.equal(r.state, 'unknown'); assert.equal(r.reason, 'TOOL_SIZE_LIMIT');
});
test('more than 50,000 entries are counted without keeping entries in memory', () => {
  const count = GOOGLE_SITEMAP_LIMITS.entries + 1;
  const body = xml(Array.from({length: count}, (_, i) => entry(i % 2 ? page : `${page}?p=${i}`, '<lastmod>bad</lastmod>')).join(''));
  const p = inspectSitemap(body, page);
  assert.equal(p.entryCount, count);
  assert.equal(p.issueCounts.TOO_MANY_ENTRIES, 1);
  assert.equal(p.issues.find(i => i.code === 'TOO_MANY_ENTRIES').value, count);
  assert.equal(p.issueCounts.DUPLICATE_LOC, Math.floor(count / 2) - 1);
  assert.equal(p.issueCounts.INVALID_LASTMOD_FORMAT, count);
  assert.ok(p.issues.filter(i => i.code === 'DUPLICATE_LOC').length <= FILE_LIMITS.examplesPerCode);
  assert.ok(p.issues.length <= 4 * FILE_LIMITS.examplesPerCode);
  assert.equal(p.entries, undefined);
});
test('external entities and entity expansion are refused, never resolved', async () => {
  const xxe = '<?xml version="1.0"?><!DOCTYPE urlset [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>' + xml(entry('&xxe;'));
  const laughs = '<?xml version="1.0"?><!DOCTYPE urlset [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;">' +
    '<!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;"><!ENTITY d "&c;&c;&c;&c;&c;&c;&c;&c;&c;&c;">]>' + xml(entry('https://example.com/&d;'));
  for (const body of [xxe, laughs]) {
    const r = await fetchSitemap(origin + '/sitemap.xml', origin, async () => chunked(body, 5), {pageUrl: page});
    assert.equal(r.inspection.state, 'unknown'); assert.equal(r.inspection.issues[0].code, 'DTD_OR_ENTITY_UNSUPPORTED');
    assert.doesNotMatch(JSON.stringify(r), /root:|aaaaaaaaaaaaaaaaaaaa/);
  }
  const undeclared = inspectSitemap(xml(entry('&xxe;')), page);
  assert.equal(undeclared.state, 'invalid'); assert.match(undeclared.issues[0].value, /undefined entity/);
});

test('Google size and entry limits are reported as errors in French and English, not as unverified', async () => {
  const body = xml(Array.from({length: 40}, (_, i) => entry(`${page}${i}`)).join(''));
  const files = await collectSiteFiles(page, {state: 'absent'}, async url => url.endsWith('/sitemap.xml') ? new Response(gzipSync(body)) : new Response('', {status: 404}),
    {includeLlms: false, limits: small});
  for (const [Audit, error, scope] of [[SitemapFiles, 'Erreur', /au plus 12 requêtes et 6 fichiers lus par audit, même origine/], [SitemapFilesEn, 'Error', /at most 12 requests and 6 files read per audit, same origin/]]) {
    const rows = Audit.audit({SeoGeoPage: {files}}).details.items;
    const finding = rows.find(r => r.observation.includes('[GOOGLE_SIZE_LIMIT]'));
    assert.equal(finding.priority, error);
    // Seule la présence de la page reste non vérifiée : le fichier n'a été lu qu'en partie.
    assert.deepEqual(rows.filter(r => r.priorityCode === 'unverified').map(r => r.element), [rows.find(r => /^(Page auditée|Audited page)$/.test(r.element)).element]);
    assert.match(rows.at(-1).correction, scope);
  }
});

const indexOf = urls => '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(u => `<sitemap><loc>${u}</loc></sitemap>`).join('') + '</sitemapindex>';
const stalled = () => new Response(new ReadableStream({start(c) { c.enqueue(new TextEncoder().encode('<urlset')); }}));
test('a 404 or HTTP error does not consume a file slot; only files actually read count', async () => {
  const children = Array.from({length: 12}, (_, i) => `${origin}/c${i}.xml`);
  const r = await collectSiteFiles(page, {state: 'absent'}, async url => {
    if (url.endsWith('/sitemap.xml')) return new Response(indexOf(children));
    if (url.endsWith('/sitemaps.xml') || /\/c[0-2]\.xml$/.test(url)) return new Response('', {status: 404});
    if (/\/c3\.xml$/.test(url)) return new Response('', {status: 503});
    return new Response(xml(entry(page)));
  }, {includeLlms: false});
  assert.equal(r.sitemaps.filter(s => s.read).length, FILE_LIMITS.files);
  assert.equal(r.sitemaps.filter(s => s.state === 'ok').length, FILE_LIMITS.files);
  assert.ok(r.sitemaps.some(s => s.url.endsWith('/sitemaps.xml') && s.state === 'absent' && !s.read));
  assert.ok(r.skipped.every(s => s.reason === 'TOOL_CRAWL_LIMIT'));
});
test('files are read in parallel, at most two at a time, and reported in launch order', async () => {
  let running = 0, peak = 0;
  const children = Array.from({length: 5}, (_, i) => `${origin}/c${i}.xml`);
  const r = await collectSiteFiles(page, {state: 'absent'}, async url => {
    running++; peak = Math.max(peak, running);
    await new Promise(resolve => setTimeout(resolve, url.endsWith('c0.xml') ? 30 : 5));
    running--;
    return url.endsWith('/sitemap.xml') ? new Response(indexOf(children)) : new Response(xml(entry(page)));
  }, {includeLlms: false});
  assert.equal(peak, FILE_LIMITS.concurrency);
  assert.deepEqual(r.sitemaps.map(s => s.url.split('/').at(-1)), ['sitemap.xml', 'sitemaps.xml', 'c0.xml', 'c1.xml', 'c2.xml', 'c3.xml']);
});
test('a global time budget bounds sitemap collection; a per-request inactivity timeout bounds each file', async () => {
  const started = Date.now();
  const r = await collectSiteFiles(page, {state: 'ok', body: 'Sitemap: https://example.com/a.xml\nSitemap: https://example.com/b.xml\nSitemap: https://example.com/c.xml'},
    async () => stalled(), {includeLlms: false, limits: {...FILE_LIMITS, budgetMs: 80, requestTimeoutMs: 10000}});
  assert.ok(Date.now() - started < 2000);
  assert.equal(r.budgetExhausted, true);
  assert.deepEqual(r.sitemaps.map(s => s.reason), ['TIME_BUDGET', 'TIME_BUDGET']);
  assert.ok(r.skipped.length >= 1 && r.skipped.every(s => s.reason === 'TIME_BUDGET'));
  const slow = await fetchSitemap(origin + '/s.xml', origin, async () => stalled(), {pageUrl: page, limits: {...FILE_LIMITS, requestTimeoutMs: 30}});
  assert.equal(slow.reason, 'TIMEOUT');
  const noHeaders = await fetchSitemap(origin + '/s.xml', origin, () => new Promise(() => {}), {pageUrl: page, limits: {...FILE_LIMITS, requestTimeoutMs: 30}});
  assert.equal(noHeaders.reason, 'TIMEOUT'); assert.equal(noHeaders.read, undefined);
  for (const [Audit, text] of [[SitemapFiles, /Budget de temps global/], [SitemapFilesEn, /Global time budget/]])
    assert.match(Audit.audit({SeoGeoPage: {files: r}}).details.items.map(i => i.observation).join('\n'), text);
});

test('page matching normalizes host case, default port and percent-encoding, but keeps distinct URLs distinct', () => {
  assert.equal(normalizeUrl('HTTPS://Example.COM:443/a%7eb/%c3%a9?q=%2f#frag'), 'https://example.com/a~b/%C3%A9?q=%2F');
  assert.equal(normalizeUrl('https://example.com'), 'https://example.com/');
  const target = 'https://example.com/a~b/été?q=%2F';
  assert.equal(inspectSitemap(xml(entry('HTTPS://EXAMPLE.com:443/a%7Eb/%c3%a9t%C3%A9?q=%2f')), target).pageListed, true);
  for (const [loc, differences] of [[page + '/', ['TRAILING_SLASH']], ['http://example.com/page', ['SCHEME']], ['https://www.example.com/page', ['WWW']],
    ['http://www.example.com/page/', ['SCHEME', 'WWW', 'TRAILING_SLASH']]]) {
    const p = inspectSitemap(xml(entry(loc)), page);
    assert.equal(p.pageListed, false, loc); assert.deepEqual(p.pageVariant.differences, differences, loc);
  }
  assert.equal(inspectSitemap(xml(entry(page + '?x=1')), page).pageVariant, undefined);
});
test('child sitemaps matching the audited page path are read first; absence is reported as N read out of M known', async () => {
  const blogPage = 'https://example.com/blog/mon-article';
  assert.equal(childPriority('https://example.com/sitemap-blog.xml', blogPage), 1);
  assert.equal(childPriority('https://example.com/sitemap-products-1.xml', blogPage), 0);
  const children = Array.from({length: 80}, (_, i) => `${origin}/sitemap-products-${i}.xml`);
  children.splice(70, 0, `${origin}/sitemap-blog.xml`);
  const requests = [];
  const files = await collectSiteFiles(blogPage, {state: 'absent'}, async url => {
    requests.push(url);
    if (url.endsWith('/sitemap.xml')) return new Response(indexOf(children));
    if (url.endsWith('/sitemap-blog.xml')) return new Response(xml(entry('http://example.com/blog/mon-article')));
    if (url.endsWith('/sitemaps.xml')) return new Response('', {status: 404});
    return new Response(xml(entry(origin + '/p')));
  }, {includeLlms: false});
  assert.equal(requests[2], `${origin}/sitemap-blog.xml`);
  const index = files.sitemaps[0].inspection;
  assert.equal(index.childCount, 81); assert.equal(index.children.length, FILE_LIMITS.childCandidates);
  assert.deepEqual({...files.page, variant: undefined}, {listedIn: [], variant: undefined, partial: 0, urlsets: 5, indexes: 1, read: 6, known: 81 + 1});
  assert.deepEqual(files.page.variant.differences, ['SCHEME']);
  for (const [Audit, text, variant] of [[SitemapFiles, 'Non trouvée dans 5 sitemaps d’URL lus (1 index lu ; 82 fichiers connus)', /autre URL.*protocole http\/https/],
    [SitemapFilesEn, 'Not found in 5 URL sitemaps read (1 index read; 82 files known)', /another URL.*http\/https protocol/]]) {
    const rows = Audit.audit({SeoGeoPage: {files}}).details.items;
    const absent = rows.find(r => r.observation === text);
    assert.equal(absent.priorityCode, 'unverified');
    assert.match(rows.find(r => r.priorityCode === 'review' && /VARIANT/.test(r.observation)).observation, variant);
  }
});

test('a sitemap on another host declared in robots.txt is reported as unverified for security, never downloaded', async () => {
  const requests = [];
  const files = await collectSiteFiles(page, {state: 'ok', body: 'User-agent: *\nSitemap: https://cdn.other.example/sitemap.xml\nSitemap: http://example.com/legacy.xml'},
    async url => { requests.push(url); return new Response('', {status: 404}); }, {includeLlms: false});
  assert.ok(requests.every(u => u.startsWith(origin + '/')));
  assert.deepEqual(files.skipped.map(s => [s.url, s.reason]), [['https://cdn.other.example/sitemap.xml', 'CROSS_SITE_ROBOTS_SITEMAP'],
    ['http://example.com/legacy.xml', 'CROSS_SITE_ROBOTS_SITEMAP']]);
  for (const [Audit, text] of [[SitemapFiles, /accepté par Google, non vérifié par sécurité/], [SitemapFilesEn, /accepted by Google, not checked for security reasons/]]) {
    const row = Audit.audit({SeoGeoPage: {files}}).details.items.find(r => r.element === 'https://cdn.other.example/sitemap.xml');
    assert.match(row.observation, text); assert.equal(row.priorityCode, 'unverified');
  }
});

test('Google checks: loc length, sitemap host, UTF-8, future lastmod, nested index, ignored changefreq/priority', async () => {
  const now = Date.parse('2026-11-30T12:00:00Z');
  const codes = (body, options = {}) => inspectSitemap(body, page, {sitemapUrl: origin + '/sitemap.xml', now, ...options}).issues.map(i => i.code);
  const long = origin + '/' + 'a'.repeat(2048 - origin.length);
  assert.equal(long.length, 2049);
  assert.deepEqual(codes(xml(entry(long.slice(0, 2048)))), []);
  assert.deepEqual(codes(xml(entry(long))), ['LOC_TOO_LONG']);
  assert.deepEqual(codes(xml(entry('https://cdn.example.com/page') + entry('http://example.com/page'))), ['LOC_OUTSIDE_SITEMAP_HOST', 'LOC_OUTSIDE_SITEMAP_HOST']);
  assert.deepEqual(codes('<?xml version="1.0" encoding="ISO-8859-1"?>' + xml(entry(page))), ['NOT_UTF8']);
  assert.deepEqual(codes('<?xml version="1.0" encoding="UTF-8"?>' + xml(entry(page))), []);
  assert.deepEqual(codes(xml(entry(page, '<lastmod>2026-12-01</lastmod>') + entry(page + '2', '<lastmod>2026-12-02T00:00:01Z</lastmod>'))), ['LASTMOD_IN_FUTURE']);
  const ignored = inspectSitemap(xml(entry(page, '<changefreq>daily</changefreq><priority>0.8</priority>') + entry(page + '2', '<priority>1</priority>')), page);
  assert.deepEqual(ignored.issues, [{code: 'GOOGLE_IGNORES_CHANGEFREQ_PRIORITY', value: 2}]);
  const nested = inspectSitemap(indexOf([origin + '/a.xml']), page, {depth: 1});
  assert.deepEqual(nested.issues.map(i => i.code), ['NESTED_SITEMAP_INDEX']); assert.deepEqual(nested.children, []);
  // Octets invalides (Latin-1 réel) : constat NOT_UTF8, pas une erreur réseau.
  const latin1 = Buffer.concat([Buffer.from(xml(entry(page + '/caf')).slice(0, -21)), Buffer.from([0xe9]), Buffer.from('</loc></url></urlset>')]);
  const r = await fetchSitemap(origin + '/sitemap.xml', origin, async () => new Response(latin1), {pageUrl: page});
  assert.equal(r.state, 'ok'); assert.equal(r.inspection.state, 'invalid'); assert.equal(r.inspection.issues[0].code, 'NOT_UTF8');
  // Un index imbriqué n'est pas suivi lors de la collecte.
  const requests = [];
  const files = await collectSiteFiles(page, {state: 'absent'}, async url => {
    requests.push(url);
    if (url.endsWith('/sitemap.xml')) return new Response(indexOf([origin + '/nested.xml']));
    if (url.endsWith('/nested.xml')) return new Response(indexOf([origin + '/deep.xml']));
    return new Response('', {status: 404});
  }, {includeLlms: false, now});
  assert.ok(!requests.some(u => u.endsWith('/deep.xml')));
  const rows = SitemapFiles.audit({SeoGeoPage: {files}}).details.items;
  assert.equal(rows.find(r => /NESTED_SITEMAP_INDEX/.test(r.observation)).priority, 'Erreur');
  const priorities = Object.fromEntries(SitemapFilesEn.audit({SeoGeoPage: {files: {...files, sitemaps: [{url: origin + '/s.xml', state: 'ok',
    inspection: inspectSitemap(xml(entry(long, '<priority>1</priority><lastmod>2030-01-01</lastmod>')), page, {now})}], skipped: [], page: undefined}}})
    .details.items.filter(r => /\[[A-Z_]+\]/.test(r.observation)).map(r => [r.observation.match(/\[([A-Z_]+)\]/)[1], r.priority]));
  assert.deepEqual(priorities, {LOC_TOO_LONG: 'Error', LASTMOD_IN_FUTURE: 'Review', GOOGLE_IGNORES_CHANGEFREQ_PRIORITY: 'Information'});
});

test('report tables keep a few examples per code followed by an exact “and N more” row, with an honest warning when cut', async () => {
  const body = xml(Array.from({length: 1000}, (_, i) => entry(i % 2 ? page : `${page}?p=${i}`, '<lastmod>bad</lastmod>')).join(''));
  const files = await collectSiteFiles(page, {state: 'absent'}, async url => url.endsWith('/sitemap.xml') ? new Response(body) : new Response('', {status: 404}), {includeLlms: false});
  for (const [Audit, more] of [[SitemapFiles, n => `: … et ${n} autres occurrences non listées`], [SitemapFilesEn, n => `: … and ${n} more occurrences not listed`]]) {
    const result = Audit.audit({SeoGeoPage: {files}});
    const rows = result.details.items, byCode = code => rows.filter(r => r.observation.includes(`[${code}]`));
    assert.equal(byCode('DUPLICATE_LOC').length, 6); assert.ok(byCode('DUPLICATE_LOC').at(-1).observation.endsWith(more(499 - 5)));
    assert.equal(byCode('INVALID_LASTMOD_FORMAT').length, 6); assert.ok(byCode('INVALID_LASTMOD_FORMAT').at(-1).observation.endsWith(more(1000 - 5)));
    assert.ok(rows.length < 30); assert.equal(result.warnings, undefined);
  }
  const robots = RobotsFile.audit({SeoGeoPage: {robots: {url: origin + '/robots.txt', state: 'ok', status: 200},
    files: {robots: inspectRobots(Array.from({length: 300}, (_, i) => `bad line ${i}`).join('\n')), sitemaps: [], skipped: []}}});
  assert.equal(robots.details.items.length, 1 + 6); assert.match(robots.details.items.at(-1).observation, /295 autres/);
  // Plus de 200 lignes même après regroupement : avertissement exact et Périmètre conservé.
  const many = {...files, page: undefined, skipped: [], sitemaps: Array.from({length: 40}, (_, i) => ({url: `${origin}/s${i}.xml`, state: 'ok',
    inspection: inspectSitemap(xml(entry('/rel', '<lastmod>bad</lastmod>') + entry(page + '#x') + entry(page + '#x') + entry('https://example.com/a', '<lastmod>2999-01-01</lastmod>')), page)}))};
  for (const [Audit, warning, scope] of [[SitemapFiles, /^Tableau limité à 200 lignes sur \d+ ; \d+ lignes ne sont pas affichées, ni les totaux par code qu’elles portent\.$/, 'Périmètre'],
    [SitemapFilesEn, /^Table limited to 200 rows out of \d+; \d+ rows are not displayed, nor the per-code totals they carry\.$/, 'Scope']]) {
    const result = Audit.audit({SeoGeoPage: {files: many}});
    assert.equal(result.details.items.length, 200); assert.match(result.warnings[0], warning);
    assert.equal(result.details.items.at(-1).element, scope);
  }
});

test('llms complementary analysis resolves repeated destinations without network access', () => {
  const inspected = inspectLlms('# Site\n\n- [A](/page)\n- [B](https://example.com/page)\n- [C](mailto:info@example.com)', 'https://example.com/llms.txt');
  assert.equal(inspected.h1Count, 1);
  assert.equal(inspected.issues.filter(i => i.code === 'DUPLICATE_LLMS_LINK').length, 1);
  assert.equal(inspected.issues.filter(i => i.code === 'LINK_NOT_HTTP_URL').length, 1);
});

test('native llms artifact accepts mislabeled Markdown but rejects observed HTML challenges',()=>{
  const page='https://example.com/';
  const markdown='# Site\n\n- [Article](/article)';
  const mislabeled=nativeLlmsFile(page,{status:200,content:markdown,headers:{'content-type':'text/html; charset=utf-8'}});
  assert.equal(mislabeled.state,'ok');
  assert.equal(mislabeled.inspection.links[0].url,'https://example.com/article');
  for(const body of ['<!doctype html><html></html>','<head><title>Challenge</title></head>','<script>challenge()</script>']){
    const result=nativeLlmsFile(page,{status:200,content:body,headers:{'Content-Type':'text/html'}});
    assert.equal(result.reason,'HTML_OR_CHALLENGE');
  }
  assert.equal(nativeLlmsFile(page,{status:429,content:'Please retry'}).reason,'HTTP_429');
  assert.equal(nativeLlmsFile(page,undefined).state,'unknown');
  assert.equal(nativeLlmsFile(page,{errorMessage:'Timed out'}).state,'unknown');
});

test('robots sitemap scheduling deduplicates declarations with comments without merging query variants',async()=>{
  const urls=[];
  const robots={state:'ok',body:['Sitemap: https://example.com/sitemap.xml#a','Sitemap: https://example.com/sitemap.xml#b','Sitemap: https://example.com/sitemap.xml?v=2'].join('\n')};
  const result=await collectSiteFiles(page,robots,async url=>{
    urls.push(url);
    return url.includes('/sitemap.xml')?new Response(xml(entry(page))):new Response('',{status:404});
  },{includeLlms:false});
  assert.equal(urls.filter(u=>u==='https://example.com/sitemap.xml').length,1);
  assert.equal(urls.filter(u=>u==='https://example.com/sitemap.xml?v=2').length,1);
  assert.equal(result.robots.declarationCount,3);
  assert.equal(result.robots.declarations[0].url,'https://example.com/sitemap.xml'); // # begins a robots.txt comment
  assert.equal(result.requests,3);
});
test('redirect cycles stop before issuing repeated requests',async()=>{
  const urls=[];
  const result=await fetchSiteFile(page,'https://example.com',async url=>{
    urls.push(url);
    return new Response(null,{status:302,headers:{location:url===page?'/other':'/page#loop'}});
  });
  assert.equal(result.reason,'REDIRECT_LIMIT');
  assert.deepEqual(urls,[page,'https://example.com/other']);
});

test('sitemap index children with fragments share one HTTP request but preserve fragment diagnostics',async()=>{
  const urls=[];
  const child='https://example.com/child.xml';
  const index='<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[child+'#a',child+'#b',child+'?v=2'].map(url=>'<sitemap><loc>'+url+'</loc></sitemap>').join('')+'</sitemapindex>';
  const result=await collectSiteFiles(page,{state:'absent'},async url=>{
    urls.push(url);
    if(url.endsWith('/sitemap.xml'))return new Response(index);
    if(url.startsWith(child))return new Response(xml(entry(page)));
    return new Response('',{status:404});
  },{includeLlms:false});
  assert.equal(urls.filter(u=>u===child).length,1);
  assert.equal(urls.filter(u=>u===child+'?v=2').length,1);
  assert.equal(urls.some(u=>u.includes('#')),false);
  assert.equal(result.sitemaps.find(s=>s.url.endsWith('/sitemap.xml')).inspection.issueCounts.LOC_HAS_FRAGMENT,2);
  assert.equal(result.requests,4);
});
