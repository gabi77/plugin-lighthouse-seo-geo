// Correctifs 0.7.1 : chaque test ci-dessous échoue sur la v0.7.0.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {SitemapFiles, RobotsFile} from '../gatherers/site-files-implementation.js';
import {SitemapFiles as SitemapFilesEn, RobotsFile as RobotsFileEn} from '../gatherers/en/site-files-implementation.js';
import {inspectSitemap, createSitemapInspector, fetchSitemap, collectSiteFiles, FILE_LIMITS} from '../packages/core/site-files.js';
import {crawlSite} from '../packages/core/site-crawl.js';

const origin = 'https://example.com', page = origin + '/page';
const xml = content => `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${content}</urlset>`;
const entry = (url, rest = '') => `<url><loc>${url}</loc>${rest}</url>`;
const indexOf = urls => '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(u => `<sitemap><loc>${u}</loc></sitemap>`).join('') + '</sitemapindex>';
const robotsWith = urls => ({state: 'ok', body: 'User-agent: *\n' + urls.map(u => `Sitemap: ${u}`).join('\n')});
const rows = (Audit, files) => Audit.audit({SeoGeoPage: {files}}).details.items;
const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

// 1. Plafond de requêtes
test('3,000 dead Sitemap lines in robots.txt produce at most 12 requests, never reported as absent beyond them', async () => {
  let requests = 0;
  const dead = Array.from({length: 3000}, (_, i) => `${origin}/dead-${i}.xml`);
  const files = await collectSiteFiles(page, robotsWith(dead), async () => { requests++; return new Response('', {status: 404}); });
  assert.ok(requests <= 12, `${requests} requêtes`);
  assert.equal(FILE_LIMITS.requests, 12);
  assert.equal(files.sitemaps.filter(s => s.state === 'absent').length, files.sitemaps.length);
  assert.ok(files.sitemaps.length <= 12);
  assert.ok(files.skipped.length > 0 && files.skipped.every(s => s.reason === 'REQUEST_LIMIT'));
  assert.equal(files.robots.declarationCount, 3000);
  assert.equal(files.page.read, 0); assert.equal(files.page.known, 3000 + 2 - files.sitemaps.length);
  for (const [Audit, scope, status] of [[SitemapFiles, /au plus 12 requêtes/, 'Non vérifié'], [SitemapFilesEn, /at most 12 requests/, 'Unverified']]) {
    const items = rows(Audit, files);
    assert.match(items.at(-1).correction, scope);
    const untried = items.filter(r => r.element.startsWith(origin + '/dead-') && /REQUEST_LIMIT/.test(r.observation));
    assert.ok(untried.length && untried.every(r => r.priority === status), 'URL non tentées : non vérifiées');
  }
});
test('404s, refused redirects, allowed redirects and valid files all count toward the request cap', async () => {
  const seen = [];
  const declared = Array.from({length: 20}, (_, i) => `${origin}/s${i}.xml`);
  const files = await collectSiteFiles(page, robotsWith(declared), async url => {
    seen.push(url);
    const i = Number(url.match(/\/s(\d+)\.xml/)?.[1] ?? -1);
    if (url.endsWith('/llms.txt') || i < 0) return new Response('', {status: 404});
    if (url.endsWith('-moved.xml')) return new Response(xml(entry(page)));
    if (i % 4 === 0) return new Response('', {status: 404});
    if (i % 4 === 1) return new Response(null, {status: 302, headers: {location: 'https://other.example/x.xml'}});
    if (i % 4 === 2) return new Response(null, {status: 301, headers: {location: `${origin}/s${i}-moved.xml`}});
    return new Response(xml(entry(origin + '/other')));
  }, {limits: {...FILE_LIMITS, files: 100}});
  assert.ok(seen.length <= 12, `${seen.length} requêtes`);
  assert.ok(seen.some(u => u.endsWith('-moved.xml')), 'les redirections suivies sont comptées');
  assert.ok(files.skipped.some(s => s.reason === 'REQUEST_LIMIT'));
});
test('robots.txt: at most 50 Sitemap declarations are read, then an “and N more” row', async () => {
  const declared = Array.from({length: 60}, (_, i) => `${origin}/m${i}.xml`);
  const fetched = new Set();
  const files = await collectSiteFiles(page, robotsWith(declared), async url => { fetched.add(url); return new Response('', {status: 404}); },
    {includeLlms: false, limits: {...FILE_LIMITS, requests: 1000, files: 1000}});
  assert.ok([...fetched].filter(u => declared.includes(u)).length <= 50);
  assert.equal(files.robots.declarations.length, 50);
  assert.equal(files.robots.declarationCount, 60);
  assert.equal(files.page.known, 60 + 2 - files.sitemaps.length);
  for (const [Audit, more] of [[RobotsFile, /… et 10 autres déclarations Sitemap non lues/], [RobotsFileEn, /… and 10 more Sitemap declarations not read/]]) {
    const items = Audit.audit({SeoGeoPage: {robots: {url: origin + '/robots.txt', state: 'ok', status: 200}, files}}).details.items;
    assert.match(items.at(-1).observation, more);
  }
});

// 2. Connexion fermée à tout arrêt anticipé
test('the connection is closed within 500 ms when a read stops early on a stalled server, gzip or not', async () => {
  const plain = xml(Array.from({length: 400}, (_, i) => entry(`http://127.0.0.1/p${i}`)).join(''));
  for (const [path, body, gzip] of [['/sitemap.xml.gz', gzipSync(plain), true], ['/sitemap.xml', plain, false]]) {
    let closedAt;
    const server = http.createServer((req, res) => { res.writeHead(200, {'content-type': 'application/xml'}); res.write(body); /* le serveur cale */ });
    server.on('connection', socket => socket.on('close', () => { closedAt = Date.now(); }));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const r = await fetchSitemap(base + path, base, fetch, {limits: {...FILE_LIMITS, sitemapBytes: 2000, requestTimeoutMs: 10000}});
      const returnedAt = Date.now();
      assert.equal(r.gzip, gzip); assert.equal(r.inspection.issues.at(-1).code, 'GOOGLE_SIZE_LIMIT');
      while (!closedAt && Date.now() - returnedAt < 1500) await new Promise(resolve => setTimeout(resolve, 20));
      assert.ok(closedAt && closedAt - returnedAt < 500, closedAt ? `fermée après ${closedAt - returnedAt} ms` : `${path} : socket encore ouverte après 1,5 s`);
    } finally { server.closeAllConnections(); server.close(); }
  }
});

// 3. Nœud XML géant et DOCTYPE géant
test('a giant text node or comment stops the analysis instead of being buffered', () => {
  const limits = {...FILE_LIMITS, nodeChars: 100000};
  for (const [open, close] of [[xml('').slice(0, -9) + '<url><loc>', '</loc></url></urlset>'], [xml('').slice(0, -9) + '<!--', '--></urlset>'],
    [xml('').slice(0, -9) + '<url><loc><![CDATA[', ']]></loc></url></urlset>'], [xml('').slice(0, -9) + '<url a="', '"><loc>x</loc></url></urlset>'],
    [xml('').slice(0, -9) + '<?pi ', '?></urlset>'], [xml('').slice(0, -9) + '<u', '/></urlset>']]) {
    const inspector = createSitemapInspector({pageUrl: page, limits});
    inspector.write(open);
    let written = 0;
    for (let i = 0; i < 40 && !inspector.stopped; i++) { inspector.write('x'.repeat(50000)); written += 50000; }
    assert.ok(inspector.stopped, 'analyse arrêtée'); assert.ok(written <= 200000, `${written} caractères écrits`);
    inspector.write(close);
    const r = inspector.end();
    assert.equal(r.state, 'unknown'); assert.equal(r.issues[0].code, 'XML_NODE_TOO_LARGE');
  }
});
test('a giant DOCTYPE cut by the size limit is classified as an unsupported DTD, not as an unknown root', async () => {
  const body = '<?xml version="1.0"?><!DOCTYPE urlset [' + '<!-- x -->'.repeat(500) + ']>' + xml(entry(page));
  const r = await fetchSitemap(origin + '/sitemap.xml', origin, async () => new Response(body), {pageUrl: page, limits: {...FILE_LIMITS, sitemapBytes: 1000}});
  assert.equal(r.inspection.issues[0].code, 'DTD_OR_ENTITY_UNSUPPORTED');
});

// 4. Coût CPU : analyse arrêtée au-delà de la limite Google d'entrées
test('analysis stops after limit + 1 entries: Google finding without parsing the rest of the file', async () => {
  const limits = {...FILE_LIMITS, entries: 100};
  const body = xml(Array.from({length: 2000}, (_, i) => entry(`${origin}/p${i}`)).join(''));
  let delivered = 0;
  const stream = new ReadableStream({pull(c) {
    if (delivered >= body.length) return c.close();
    c.enqueue(new TextEncoder().encode(body.slice(delivered, delivered += 512)));
  }});
  const r = await fetchSitemap(origin + '/sitemap.xml', origin, async () => new Response(stream), {pageUrl: page, limits});
  assert.equal(r.inspection.entryCount, 101);
  assert.equal(r.inspection.truncated, true);
  assert.equal(r.inspection.issueCounts.TOO_MANY_ENTRIES, 1);
  assert.ok(delivered < body.length / 2, `${delivered} octets lus sur ${body.length}`);
});

// 5. et 6. CLI --crawl et User-Agent du crawl
test('--crawl uses a bounded sample of the streamed sitemaps and sends the current User-Agent', async () => {
  const listed = Array.from({length: 30}, (_, i) => `${origin}/products/p${i}`);
  const agents = [];
  const files = await collectSiteFiles(origin + '/', {state: 'absent'}, async url => url.endsWith('/sitemap.xml')
    ? new Response(xml(listed.map(u => entry(u)).join(''))) : new Response('', {status: 404}), {includeLlms: false});
  const site = await crawlSite(origin + '/', {files, robots: {state: 'absent'}, profile: [], maxPages: 4, fetcher: async (url, init) => {
    agents.push(init.headers['user-agent']);
    return new Response('<title>x</title>', {headers: {'content-type': 'text/html'}});
  }});
  assert.equal(site.sitemapCoverage.declared, 30);
  assert.equal(site.sitemapChecks.length, 1);
  assert.ok(agents.length && agents.every(a => a === `LighthouseSeoGeoAudit/${version} (+bounded-site-crawl)`), agents[0]);
});
test('the crawl sample is bounded and spread from the start to the end of the sitemap', () => {
  const {sample} = inspectSitemap(xml(Array.from({length: 1000}, (_, i) => entry(`${origin}/p${i}`)).join('')), page);
  assert.ok(sample.length <= FILE_LIMITS.sampleUrls && sample.length >= FILE_LIMITS.sampleUrls / 2, String(sample.length));
  assert.equal(sample[0], origin + '/p0');
  assert.ok(Number(sample.at(-1).match(/p(\d+)$/)[1]) >= 900, sample.at(-1));
});

// 7. et 8. Codes et textes du rapport
test('report wording: honest truncation, URL sitemaps counted apart from indexes, plurals, no “:?” nor “— —”', async () => {
  const files = await collectSiteFiles(page, {state: 'absent'}, async url => {
    if (url.endsWith('/sitemap.xml')) return new Response(indexOf([origin + '/a.xml', origin + '/b.xml']));
    if (url.endsWith('/a.xml')) return new Response(xml(entry(origin + '/x')));
    if (url.endsWith('/b.xml')) return new Response(xml(entry(origin + '/y') + entry(origin + '/z')));
    return new Response('', {status: 404});
  }, {includeLlms: false});
  for (const [Audit, absent, one, two, sitemapsRead] of [
    [SitemapFiles, 'Absent — HTTP 404', '1 entrée', '2 entrées', 'Non trouvée dans 2 sitemaps d’URL lus (1 index lu ; 3 fichiers connus)'],
    [SitemapFilesEn, 'Missing — HTTP 404', '1 entry', '2 entries', 'Not found in 2 URL sitemaps read (1 index read; 3 files known)']]) {
    const items = rows(Audit, files);
    const text = JSON.stringify(items);
    assert.doesNotMatch(text, /:\?|— —|—  —|— 0 entr/);
    assert.equal(items.find(r => r.element === origin + '/sitemaps.xml').observation, absent);
    assert.ok(items.some(r => r.element === origin + '/a.xml' && r.observation.endsWith(one)));
    assert.ok(items.some(r => r.element === origin + '/b.xml' && r.observation.endsWith(two)));
    assert.ok(items.some(r => r.observation === sitemapsRead), sitemapsRead);
  }
  const issueWithoutLine = {...files, page: undefined, sitemaps: [{url: origin + '/s.xml', state: 'ok', inspection: {kind: 'urlset', state: 'parsed', entryCount: 1,
    issues: [{code: 'NOT_UTF8', value: 'ISO-8859-1'}], issueCounts: {NOT_UTF8: 1}}}]};
  assert.ok(rows(SitemapFiles, issueWithoutLine).some(r => r.element === origin + '/s.xml' && /NOT_UTF8/.test(r.observation)));
});
test('Google limits: “split the sitemap”, an Expected text consistent with Error, thin-space thousands', async () => {
  const body = xml(Array.from({length: 40}, (_, i) => entry(`${page}${i}`)).join(''));
  const files = await collectSiteFiles(page, {state: 'absent'}, async url => url.endsWith('/sitemap.xml') ? new Response(body) : new Response('', {status: 404}),
    {includeLlms: false, limits: {...FILE_LIMITS, sitemapBytes: 1000}});
  for (const [Audit, split, thousands, error] of [[SitemapFiles, /découper le sitemap/i, '50 000', 'Erreur'], [SitemapFilesEn, /split the sitemap/i, '50,000', 'Error']]) {
    const finding = rows(Audit, files).find(r => /GOOGLE_SIZE_LIMIT/.test(r.observation));
    assert.equal(finding.priority, error);
    assert.match(finding.correction, split);
    assert.doesNotMatch(finding.expected, /ne constituent pas une non-conformité|do not constitute non-compliance/);
    assert.ok(Audit.meta.description.includes(thousands), Audit.meta.description);
    assert.ok(rows(Audit, files).at(-1).correction.includes(thousands));
  }
  const many = inspectSitemap(xml(Array.from({length: 1234}, (_, i) => entry(`${origin}/q${i}`)).join('')), page, {limits: {...FILE_LIMITS, entries: 1000}});
  const items = rows(SitemapFiles, {...files, page: undefined, sitemaps: [{url: origin + '/big.xml', state: 'ok', inspection: many}]});
  assert.ok(items.some(r => r.element === origin + '/big.xml' && /1 001 entrées/.test(r.observation)), JSON.stringify(items.map(r => r.observation)));
});
test('a cut report table no longer claims that per-code totals remain exact', () => {
  const many = {robots: {declarations: [], issues: []}, limits: FILE_LIMITS, page: undefined, skipped: [], sitemaps: Array.from({length: 40}, (_, i) => ({url: `${origin}/s${i}.xml`, state: 'ok',
    inspection: inspectSitemap(xml(entry('/rel', '<lastmod>bad</lastmod>') + entry(page + '#x') + entry(page + '#x') + entry(origin + '/a', '<lastmod>2999-01-01</lastmod>')), page)}))};
  for (const Audit of [SitemapFiles, SitemapFilesEn]) {
    const result = Audit.audit({SeoGeoPage: {files: many}});
    assert.doesNotMatch(result.warnings[0], /exact/);
    assert.match(result.warnings[0], /200/);
  }
});
