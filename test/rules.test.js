import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel, directives} from '../packages/core/document.js';
import {seoRules, geoRules} from '../packages/core/rules.js';
import {fetchRobots, robotDecisions} from '../packages/core/robots.js';
import {makeAudit} from '../packages/core/index.js';

const url = 'https://example.com/page';
const model = html => documentModel(html, url);
const run = (id, html, context = {}) => [...seoRules, ...geoRules].find(r => r.id === id).run(model(html), context);

test('Title: entities, empty, duplicate and no arbitrary length cap', () => {
  assert.equal(run('seo-title-details', '<title>A &amp; B</title>').score, 1);
  assert.equal(run('seo-title-details', '<title> </title>').score, null);
  assert.equal(run('seo-title-details', '<title>A</title><title>B</title>').score, 0);
  assert.equal(run('seo-title-details', `<title>${'A'.repeat(200)}</title>`).score, 1);
});
test('Descriptions: duplicate and whitespace-only fail', () => {
  assert.equal(run('seo-description-details', '<meta name="DESCRIPTION" content="   ">').score, null);
  assert.equal(run('seo-description-details', '<meta name="description" content="Bonjour">').score, 1);
});
test('Canonical: base URL, external canonical, invalid scheme and fragment', () => {
  const m = model('<base href="https://cdn.example.com/a/"><link rel="canonical" href="../b">');
  assert.equal(m.resolve('../b'), 'https://cdn.example.com/b');
  assert.equal(run('seo-canonical-details', '<link rel="canonical" href="https://other.example/a">').score, 1);
  assert.equal(run('seo-canonical-details', '<link rel="canonical" href="javascript:alert(1)">').score, 0);
  assert.equal(run('seo-canonical-details', '<link rel="canonical" href="/a#b">').score, 0);
  assert.equal(run('seo-canonical-details', '').scoreDisplayMode, 'informative');
});
test('Indexability: only Googlebot-specific evidence, no duplicate native score', () => {
  const response = {statusCode: 200, responseHeaders: [{name: 'X-Robots-Tag', value: 'noindex'}]};
  const generic = run('seo-indexability-details', '<meta name="robots" content="index,follow">', {response});
  assert.equal(generic.score, null);
  assert.equal(generic.notApplicable, true);
  const scoped = run('seo-indexability-details', '<meta name="googlebot" content="none">', {response});
  assert.equal(scoped.score, null);
  assert.equal(scoped.notApplicable, undefined);
  assert.ok(scoped.items.some(i => i.element.includes('[googlebot]') && i.priority === 'À vérifier'));
  assert.ok(scoped.items.some(i => i.element.includes('[*]') && i.priority === 'À vérifier'));
  response.responseHeaders[0].value = 'GPTBot: noindex, nofollow';
  assert.equal(run('seo-indexability-details', '', {response}).notApplicable, true);
  assert.equal(directives(model(''), response.responseHeaders)[0].agent, 'gptbot');
  response.responseHeaders[0].value = 'Googlebot: max-snippet: 0, noindex';
  assert.ok(run('seo-indexability-details', '', {response}).items.some(i=>i.priority==='À vérifier'));
  assert.equal(run('seo-indexability-details', '').displayValue, 'Non vérifié');
});
test('Hreflang: optional, absolute URL, duplicate languages, x-default', () => {
  assert.equal(run('seo-hreflang-details', '').notApplicable, true);
  assert.equal(run('seo-hreflang-details', '<link rel="alternate" hreflang="fr" href="/fr">').score, 0);
  assert.equal(run('seo-hreflang-details', '<link rel="alternate" hreflang="x-default" href="https://example.com/">').score, 1);
  assert.equal(run('seo-hreflang-details', '<link rel="alternate" hreflang="fr" href="https://example.com/a"><link rel="alternate" hreflang="fr" href="https://example.com/b">').score, 0);
});
test('JSON-LD: malformed, arrays, graph, nested entities and no invented requirement', () => {
  assert.equal(run('seo-jsonld-syntax', '<script type="application/ld+json">{oops}</script>').score, 0);
  const html = '<script type="application/ld+json">{"@graph":[{"@type":"Product","name":"Test"},{"@type":"Organization","name":"ACME"}]}</script>';
  assert.equal(model(html).entities.length, 2);
  assert.equal(run('seo-jsonld-syntax', html).score, 1);
  assert.equal(run('seo-jsonld-syntax', '').notApplicable, true);
  assert.equal(run('seo-structured-data-profile', html).score, null);
});
test('Editorial signals never invent ranking penalties', () => {
  assert.equal(run('seo-heading-structure', '<h1>A</h1><h1>B</h1>').score, null);
  assert.equal(run('geo-content-review', '').scoreDisplayMode, 'manual');
  for (const rule of geoRules.filter(r => !['geo-indexability', 'geo-snippet-eligibility'].includes(r.id))) assert.equal(rule.weight, 0);
});
test('GEO snippet eligibility is agent-specific and does not reject positive limits', () => {
  const response = {statusCode: 200, responseHeaders: []};
  assert.equal(run('geo-snippet-eligibility', '<meta name="googlebot" content="max-snippet: 0">', {response}).score, 0);
  assert.equal(run('geo-snippet-eligibility', '<meta name="robots" content="max-snippet: 100">', {response}).score, 1);
  response.responseHeaders = [{name: 'X-Robots-Tag', value: 'GPTBot: nosnippet'}];
  assert.equal(run('geo-snippet-eligibility', '', {response}).score, 1);
});
test('GEO entity graph resolves local identities and editorial relationships without invented scoring', () => {
  const html = '<script type="application/ld+json">'+JSON.stringify({
    '@context':'https://schema.org','@graph':[
      {'@type':'Organization','@id':'https://example.com/#org',name:'Example',url:'https://example.com/'},
      {'@type':'Person','@id':'https://example.com/#author',name:'Alice',url:'https://example.com/alice'},
      {'@type':'Article',headline:'Guide',author:{'@id':'https://example.com/#author'},publisher:{'@id':'https://example.com/#org'},
        datePublished:'2026-01-01',dateModified:'2026-02-01'}
    ]})+'</script>';
  assert.ok(run('geo-identity-signals',html).items.some(i=>/Example|Alice/.test(i.observation)));
  assert.equal(run('geo-entity-linking',html).items.some(i=>i.priority==='À vérifier'),false);
  const editorial=run('geo-author-publisher-consistency',html);
  assert.ok(editorial.items.some(i=>i.element==='author'));
  assert.ok(editorial.items.some(i=>i.element==='publisher'));
  assert.equal(run('geo-date-signals',html).items.some(i=>i.priority==='À vérifier'),false);
});

test('GEO dates flag invalid order without becoming a scored ranking claim', () => {
  const html='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'Article',
    headline:'Guide',datePublished:'2026-05-01',dateModified:'2026-04-01'})+'</script>';
  const result=run('geo-date-signals',html);
  assert.equal(result.score,null);
  assert.ok(result.items.some(i=>i.priority==='À vérifier'));
});

test('GEO multimodal, main-content and agentic diagnostics remain contextual', () => {
  const html='<main><h1>Guide</h1><img src="/a.jpg"><button></button><div onclick="go()">Action</div></main>';
  assert.ok(run('geo-multimodal-readiness',html).items.every(i=>i.priority!=='À vérifier'));
  assert.ok(run('geo-multimodal-readiness','<img>').items.some(i=>i.priority==='À vérifier'));
  assert.ok(run('geo-multimodal-readiness',html).items.every(i=>!i.observation.includes('alt absent')));
  assert.equal(run('geo-main-content-readiness',html).score,null);
  const agentic=run('geo-agentic-readiness',html);
  assert.ok(agentic.items.filter(i=>i.priority==='À vérifier').length>=2);
});

test('Bing grounding controls are isolated from Google scoring', () => {
  const response={statusCode:200,responseHeaders:[]};
  const result=run('geo-bing-grounding-controls','<meta name="bingbot" content="noarchive,nocache">',{response});
  assert.equal(result.score,null);
  assert.ok(result.items.some(i=>/noarchive/.test(i.observation) && i.priority==='À vérifier'));
});

test('Lighthouse meta IDs are unique and weighted checks have failure titles', () => {
  const rules = [...seoRules, ...geoRules];
  assert.equal(new Set(rules.map(r => r.id)).size, rules.length);
  for (const rule of rules) {
    const audit = makeAudit(rule);
    assert.equal(audit.meta.id, rule.id);
    if (rule.weight) assert.ok(audit.meta.failureTitle);
  }
});
test('Robots rules distinguish search, training and most-specific path', () => {
  const artifact = {state: 'ok', body: 'User-agent: *\nDisallow: /\n\nUser-agent: OAI-SearchBot\nAllow: /page\nDisallow: /\n\nUser-agent: GPTBot\nDisallow: /'};
  const decisions = robotDecisions(artifact, url);
  assert.equal(decisions.find(d => d.agent === 'OAI-SearchBot').allowed, true);
  assert.equal(decisions.find(d => d.agent === 'GPTBot').allowed, false);
  assert.equal(decisions.find(d => d.agent === 'Googlebot').allowed, false);
});
test('Robots wildcard end marker and allow precedence', () => {
  const artifact = {state: 'ok', body: 'User-agent: *\nDisallow: /*?secret=\nDisallow: /private$\nAllow: /private/public'};
  assert.equal(robotDecisions(artifact, 'https://example.com/private')[0].allowed, false);
  assert.equal(robotDecisions(artifact, 'https://example.com/private/public')[0].allowed, true);
});
test('Robots fetch: 404 is absent, 403/429/500/challenge/error are unknown', async () => {
  for (const status of [403, 429, 500]) assert.equal((await fetchRobots(url, async () => new Response('', {status}))).state, 'unknown');
  assert.equal((await fetchRobots(url, async () => new Response('', {status: 404}))).state, 'absent');
  assert.equal((await fetchRobots(url, async () => new Response('<html>Challenge</html>'))).state, 'unknown');
  assert.equal((await fetchRobots(url, async () => new Response('access denied'))).state, 'unknown');
  assert.equal((await fetchRobots(url, async () => {throw new Error('network');})).state, 'unknown');
  assert.equal(robotDecisions({state: 'unknown'}, url)[0].allowed, undefined);
});
test('Robots fetch bounds size and redirects, preserves empty valid file', async () => {
  assert.equal((await fetchRobots(url, async () => new Response('x'.repeat(512001)))).state, 'unknown');
  assert.equal((await fetchRobots(url, async () => new Response('', {status: 302, headers: {location: 'https://other.example/robots.txt'}}))).state, 'unknown');
  assert.equal((await fetchRobots(url, async () => new Response('', {status: 302, headers: {location: '/robots.txt'}}))).state, 'unknown');
  assert.equal((await fetchRobots(url, async () => new Response('# empty rules'))).state, 'ok');
});
