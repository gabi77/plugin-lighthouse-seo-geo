import test from 'node:test';
import assert from 'node:assert/strict';
import {crawlSite} from '../packages/core/site-crawl.js';
import {compareSite} from '../scripts/site-comparison.js';
import {classifyTimeline} from '../gatherers/lcp-snap-audit.js';
test('first-run sitemap evidence, explicit intent and category pagination share one budget',async()=>{
  const start='https://example.com/';
  const listed=start+'products/a';
  const files={sitemaps:[{url:start+'map.xml',inspection:{kind:'urlset',state:'parsed',entryCount:1,sample:[listed]}}]};
  const pages=await crawlSite(start,{files, robots:{state:'absent'},profile:[{pathPrefix:'/products/',indexable:true}],maxPages:3,
    fetcher:async url=>new Response(url===listed?'<meta name="robots" content="noindex">':'<a href="/?p=2">2</a>',
      {headers:{'content-type':'text/html'}})});
  assert.equal(pages.sitemapCoverage.htmlChecked,1);
  assert.equal(pages.sitemapChecks[0].intent,'mismatch');
  assert.deepEqual(pages.sitemapChecks[0].codes,['noindex']);
  assert.ok(pages.pagination.some(p=>p.target===start+'?p=2' && p.state==='ok'));
  assert.equal(pages.pages.length,3);
  const previous=structuredClone(pages);
  previous.assessments.find(p=>p.url===listed).noindex=false;
  previous.assessments.pop();
  const delta=compareSite(previous,pages);
  assert.equal(delta.changes[0].field,'noindex');
  assert.equal(delta.unverified.length,1);
});
test('LCP distinguishes missing observations, input, scroll order and candidate absence',()=>{
  const t={supported:true,firstInput:null,firstCandidate:null,firstMandatory:null};
  assert.equal(classifyTimeline(null),'unverified');
  assert.equal(classifyTimeline(t),'no-candidate');
  assert.equal(classifyTimeline({...t,firstMandatory:{time:8}}),'early-snap');
  assert.equal(classifyTimeline({...t,firstMandatory:{time:8},firstCandidate:3}),'candidate');
  assert.equal(classifyTimeline({...t,firstMandatory:{time:8},firstInput:2}),'no-candidate');
});
