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
  assert.equal(run('seo-title-details', '<title> </title>').score, 0);
  assert.equal(run('seo-title-details', '<title>A</title><title>B</title>').score, 0);
  assert.equal(run('seo-title-details', `<title>${'A'.repeat(200)}</title>`).score, 1);
});
test('Descriptions: duplicate and whitespace-only fail', () => {
  assert.equal(run('seo-description-details', '<meta name="DESCRIPTION" content="   ">').score, 0);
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
test('Indexability: most restrictive wins, none alias, robot-scoped headers', () => {
  const response = {statusCode: 200, responseHeaders: [{name: 'X-Robots-Tag', value: 'noindex'}]};
  assert.equal(run('seo-indexability-details', '<meta name="robots" content="index,follow">', {response}).score, 0);
  assert.equal(run('seo-indexability-details', '<meta name="googlebot" content="none">', {response: {statusCode: 200}}).score, 0);
  response.responseHeaders[0].value = 'GPTBot: noindex, nofollow';
  assert.equal(run('seo-indexability-details', '', {response}).score, 1);
  assert.equal(directives(model(''), response.responseHeaders)[1].agent, 'gptbot');
  response.responseHeaders[0].value = 'max-snippet: 0, noindex';
  assert.equal(run('seo-indexability-details', '', {response}).score, 0);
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
