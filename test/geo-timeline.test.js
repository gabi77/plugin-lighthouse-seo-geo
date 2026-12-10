import test from 'node:test';
import assert from 'node:assert/strict';
import {modelForAudit} from '../packages/core/document.js';
import {fieldTimeline} from '../packages/core/geo-timeline.js';
import {timelineSvg, embedTimeline} from '../scripts/geo-timeline-svg.js';
import {crawlSite} from '../packages/core/site-crawl.js';

test('the shared model survives wrappers but stays specific to a document', () => {
  const a = {URL: {finalDisplayedUrl: 'https://example.test/'}, MainDocumentContent: '<h1>Title</h1>'};
  assert.equal(modelForAudit(a), modelForAudit({...a}));
  assert.notEqual(modelForAudit(a), modelForAudit({...a, MainDocumentContent: '<h1>Changed</h1>'}));
});

test('NO_LCP preserves observed fields, unknown times and a bounded end', () => {
  const model = modelForAudit({MainDocumentContent: '<h1>Title</h1>', URL: {finalDisplayedUrl: 'https://example.test/'}});
  const t = fieldTimeline(model, {endedAt: 700, responseEnd: null, observed: {title: {time: 145, value: 'Title', selector: 'h1'}}},
    {supported: true, lastCandidate: null});
  assert.equal(t.profile, 'page');
  assert.equal(t.rows.find(r => r.kind === 'noLcp').time, 700);
  assert.equal(t.rows.find(r => r.kind === 'html').time, null);
  assert.ok(t.rows.some(r => r.kind === 'dom' && r.time === 145));
  assert.ok(t.rows.some(r => r.kind === 'missing' && r.field === 'intro'));
  const audit = {displayValue: 'Page', details: {items: t.rows}};
  assert.match(timelineSvg(audit, 'fr', {errorMessage: 'NO_LCP'}), /LCP non mesuré/u);
  assert.doesNotMatch(timelineSvg(audit, 'fr', {numericValue: 150}), /LCP non mesuré/u);
});

test('SVG treats excerpts and selectors as text, assigns only local event links', () => {
  const svg = timelineSvg({displayValue: 'Page', details: {items: [{kind: 'dom', time: 4, value: '<script>alert(1)</script>', proof: '"bad"'}]}}, 'en');
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('href="#geo-step-1"'));
  const row = {kind: 'dom', field: 'price', name: 'Price', value: '<script>test</script>'};
  const html = embedTimeline('<body></body>', svg, {details: {items: [row]}}, 'en');
  assert.ok(html.includes('Compare fields by source'));
  assert.ok(html.includes('<td>Not identified</td>'));
  assert.ok(html.includes('<td>&lt;script&gt;test&lt;/script&gt;</td>'));
});

test('chunked HTML stops and cancels the stream at its byte budget', async () => {
  let cancelled = false;
  const stream = new ReadableStream({pull(controller) { controller.enqueue(new Uint8Array(8)); },
    cancel() { cancelled = true; }});
  const result = await crawlSite('https://example.test/', {maxPages: 1, limits: {bytes: 10},
    fetcher: async () => new Response(stream, {headers: {'content-type': 'text/html'}})});
  assert.equal(result.pages[0].reason, 'TOOL_SIZE_LIMIT');
  assert.equal(cancelled, true);
});

test('timeline includes optional commercial and editorial fields only when evidence exists',()=>{
 const url='https://example.test/product';
 const schema={'@context':'https://schema.org','@type':'Product',name:'Product',sku:'SKU-7',aggregateRating:{'@type':'AggregateRating',ratingValue:4.5,reviewCount:12}};
 const m=modelForAudit({URL:{finalDisplayedUrl:url},MainDocumentContent:'<script type="application/ld+json">'+JSON.stringify(schema)+'</script><main><h1>Product</h1></main>'});
 const t=fieldTimeline(m,{responseEnd:200,endedAt:800,observed:{sku:{time:350,value:'SKU-7',selector:'[itemprop=sku]'},reviewCount:{time:600,value:'12',selector:'[itemprop=reviewCount]'}}},null);
 assert.equal(t.profile,'product');assert.equal(t.rows.find(r=>r.kind==='json'&&r.field==='rating').value,'4.5');
 assert.ok(t.rows.some(r=>r.kind==='missing'&&r.field==='rating'));assert.ok(t.rows.some(r=>r.kind==='dom'&&r.field==='reviewCount'&&r.time===600));
 assert.ok(!t.rows.some(r=>r.field==='modified'));
 const article={'@context':'https://schema.org','@type':'Article',headline:'News',dateModified:'2025-01-03'};
 const a=fieldTimeline(modelForAudit({URL:{finalDisplayedUrl:url},MainDocumentContent:'<script type="application/ld+json">'+JSON.stringify(article)+'</script>'}),{responseEnd:100,endedAt:200,observed:{}},null);
 assert.equal(a.rows.find(r=>r.kind==='json'&&r.field==='modified').value,'2025-01-03');
});
