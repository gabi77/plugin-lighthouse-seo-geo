import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {seoRules, geoRules} from '../packages/core/rules.js';
import {crawlSite} from '../packages/core/site-crawl.js';
import {siteSummary} from '../scripts/site-summary.js';
import {nativeLlmsFile} from '../packages/core/site-files.js';
import Drift from '../gatherers/metadata-drift-implementation.js';

const url = 'https://example.org/';
test('only the document head title counts and a generic noindex has no custom scored owner', () => {
  const m = documentModel('<title>Page</title><meta name="robots" content="noindex"><svg><title>Menu</title></svg>', url);
  const ctx = {response:{statusCode:200,responseHeaders:[]}};
  assert.equal(m.titles.length, 1);
  assert.equal(seoRules.find(r=>r.id==='seo-title-details').run(m,ctx).score, 1);
  const failures = [...seoRules,...geoRules].filter(r=>r.weight && r.run(m,ctx).score===0);
  assert.deepEqual(failures.map(r=>r.id), []); // Generic noindex is owned by native Lighthouse.
});

test('shared native file treats blocked, absent and HTML responses separately', () => {
  assert.equal(nativeLlmsFile(url,{status:403}).state,'unknown');
  assert.equal(nativeLlmsFile(url,{status:410}).state,'absent');
  assert.equal(nativeLlmsFile(url,{status:200,content:'<html>'}).reason,'HTML_OR_CHALLENGE');
  assert.equal(nativeLlmsFile(url,{status:200,content:'# Guide'}).inspection.title,'Guide');
});

test('canonical redirect to scoped noindex retains evidence and crawl summary escapes remote text', async () => {
  const fetcher = async target => {
    const path = new URL(target).pathname;
    if (path==='/canonical') return new Response(null,{status:301,headers:{location:'/final'}});
    if (path==='/final') return new Response('<title>Other</title>',{headers:{'content-type':'text/html','x-robots-tag':'googlebot: noindex'}});
    if (path==='/broken') return new Response(null,{status:404});
    const head = '<title>&lt;script&gt;</title><meta name="description" content="Repeat">';
    return new Response(head + '<a href="/broken">Menu</a><a href="/other">Other</a><a href="/source">Source</a>',
      {headers:{'content-type':'text/html',...(path==='/source'?{link:'</canonical>; rel="canonical"'}:{})}});
  };
  const site = await crawlSite(url,{fetcher,maxDepth:2});
  assert.equal(site.brokenDestinations.length,1);
  assert.ok(site.brokenDestinations[0].occurrences.length>=2);
  assert.equal(site.duplicateMetadata.length,2);
  const check=site.canonicalChecks.find(c=>c.status==='noindex');
  assert.equal(check.redirects[0].status,301);
  assert.equal(check.declarations[0].source,'HTTP Link');
  assert.equal(check.targetBlocking[0].agent,'googlebot');
  for (const lang of ['en','fr']) {
    const html=siteSummary(site,lang);
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(!html.includes('<script>'));
  }
});

test('visible price mismatches require a unique offer identity and comparable currency', () => {
  const html='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'Offer','@id':'#offer',price:2,priceCurrency:'EUR'})+'</script>';
  const check=visibleOffers=>Drift.audit({MainDocumentContent:html,URL:{finalDisplayedUrl:url},SeoGeoPage:{rendered:{metas:[],canonicals:[],visibleOffers}}}).details.items.at(-1).priorityCode;
  const offer={id:url+'#offer',price:'3,00',currency:'EUR'};
  assert.equal(check([offer]),'review');
  assert.equal(check([{...offer,price:'2,00'}]),'pass');
  assert.equal(check([offer,offer]),'unverified');
  assert.equal(check([{...offer,id:url+'#another'}]),'unverified');
});
