import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchRobots,robotDecisions} from '../packages/core/robots.js';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {inspectRobots, inspectSitemap, inspectLlms, fetchSiteFile, collectSiteFiles, FILE_LIMITS} from '../packages/core/site-files.js';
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
  const big = 'x'.repeat(FILE_LIMITS.bytes+1);
  assert.equal((await fetchSiteFile(page,'https://example.com',async()=>new Response(big))).reason,'TOOL_SIZE_LIMIT');
  assert.equal((await fetchSiteFile(page,'https://example.com',async()=>new Response(gzipSync(big)))).state,'unknown');
  const small=xml(entry(page));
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
