import test from 'node:test';
import assert from 'node:assert/strict';
import {crawlSite, SITE_CRAWL_LIMITS} from '../packages/core/site-crawl.js';

const html = body => `<!doctype html><html><head><title>Test</title>${body}</head><body></body></html>`;
const response = (body, status = 200, headers = {'content-type': 'text/html; charset=utf-8'}) => new Response(body, {status, headers});

test('default crawl budget is 20 pages at depth 1', () => {
  assert.equal(SITE_CRAWL_LIMITS.pages, 20);
  assert.equal(SITE_CRAWL_LIMITS.depth, 1);
  assert.equal(SITE_CRAWL_LIMITS.maxPages, 20);
});

test('bounded crawl checks broken internal links, canonical target and reciprocal hreflang', async () => {
  const pages = new Map([
    ['https://example.com/', html('<link rel="canonical" href="/canonical"><link rel="alternate" hreflang="en" href="/en"><a href="/broken">Broken</a>')],
    ['https://example.com/canonical', html('<link rel="canonical" href="/canonical">')],
    ['https://example.com/en', html('<link rel="alternate" hreflang="fr" href="https://example.com/">')],
  ]);
  const fetcher = async url => url === 'https://example.com/broken' ? response('', 404) : response(pages.get(url) || '');
  const result = await crawlSite('https://example.com/', {maxPages: 10, maxDepth: 1, fetcher});
  assert.equal(result.summary.brokenInternalLinks, 1);
  assert.equal(result.brokenLinks[0].target, 'https://example.com/broken');
  assert.equal(result.canonicalChecks.find(x => x.target === 'https://example.com/canonical').status, 'ok');
  assert.equal(result.hreflangChecks.find(x => x.target === 'https://example.com/en').status, 'ok');
});

test('crawl reports missing hreflang return link and leaves external targets unverified', async () => {
  const fetcher = async url => {
    if (url === 'https://example.com/') return response(html('<link rel="alternate" hreflang="en" href="/en"><link rel="canonical" href="https://other.example/page">'));
    if (url === 'https://example.com/en') return response(html(''));
    return response('', 404);
  };
  const result = await crawlSite('https://example.com/', {maxPages: 5, maxDepth: 1, fetcher});
  assert.equal(result.hreflangChecks[0].status, 'missing-return-link');
  assert.equal(result.canonicalChecks[0].status, 'unverified-external-origin');
});

test('crawl respects page limits without claiming unvisited links are broken', async () => {
  const fetcher = async url => response(html(url.endsWith('/') ? '<a href="/a">A</a><a href="/b">B</a>' : ''));
  const result = await crawlSite('https://example.com/', {maxPages: 1, maxDepth: 1, fetcher});
  assert.equal(result.pages.length, 1);
  assert.equal(result.brokenLinks.length, 0);
  assert.equal(result.summary.unverifiedInternalLinks, 2);
  assert.equal(result.summary.skippedByPageLimit, 2);
});

test('crawl rejects unsafe budgets', async () => {
  await assert.rejects(() => crawlSite('https://example.com/', {maxPages: 21}), /between 1 and 20/);
  await assert.rejects(() => crawlSite('https://example.com/', {maxDepth: 4}), /between 0 and 3/);
});

test('crawl reports near-duplicate content and conflicting repeated JSON-LD identities', async () => {
  const repeated = Array.from({length: 45}, (_, i) => `atelier vélo réparation entretien conseil ${i % 5}`).join(' ');
  const page = (name, link = '') => `<!doctype html><html><head><title>${name}</title>
    <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Organization','@id':'https://example.com/#org',name})}</script>
    </head><body><main><h1>${name}</h1><p>${repeated}</p>${link}</main></body></html>`;
  const fetcher = async url => {
    if (url === 'https://example.com/') return response(page('Atelier A','<a href="/other">Other</a>'));
    if (url === 'https://example.com/other') return response(page('Atelier B'));
    return response('',404);
  };
  const result = await crawlSite('https://example.com/', {maxPages: 2, maxDepth: 1, fetcher});
  assert.equal(result.summary.nearDuplicatePairs, 1);
  assert.ok(result.contentSimilarity[0].similarity >= 0.85);
  assert.equal(result.summary.entityConflicts, 1);
  assert.equal(result.entityConflicts[0].id, 'https://example.com/#org'.replace('#org',''));
  assert.deepEqual(result.entityConflicts[0].names.sort(), ['Atelier A','Atelier B']);
});

