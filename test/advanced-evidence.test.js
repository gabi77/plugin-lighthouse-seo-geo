import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeAdvancedEvidence} from '../packages/core/advanced-evidence.js';
import {inspectAgentProfiles} from '../packages/core/agent-profile-probes.js';
import {nativeRobots} from '../gatherers/native-policy-audits.js';
import {correlatePageDates,contentResourceEvidence} from '../packages/core/page-provenance.js';
import {embedAdvancedEvidence} from '../scripts/advanced-evidence-report.js';
import {inspectFeed} from '../packages/core/feed-inspection.js';
import {inspectSitemap} from '../packages/core/site-files.js';

const page='https://example.com/product';
const offer=page+'#offer',article=page+'#article';
const schema=(...items)=>JSON.stringify({'@context':'https://schema.org','@graph':items});
const html=(json,body='')=>'<html><head><script type="application/ld+json">'+json+'</script></head><body><main>'+body+'</main></body></html>';
const snapshot=(json,extra={})=>({url:page,text:'',visibleOffers:[],evidence:{baseUrl:page,jsonld:[json],jsonldLimited:false,visibleTextLimited:false,questions:[],dates:[],formEvidence:[],...extra}});
test('Basic native policy preserves missing, limited and challenged evidence',()=>{
 assert.equal(nativeRobots(page,{status:404,content:null}).state,'absent');
 assert.equal(nativeRobots(page,{status:429,content:'User-agent: *'}).reason,'HTTP_429');
 assert.equal(nativeRobots(page,{status:200,content:'<html>challenge</html>'}).state,'unknown');
 assert.equal(nativeRobots(page,{status:200,content:'User-agent: *\nDisallow: /'}).source,'lighthouse-native');
 assert.equal(nativeRobots(page,undefined).state,'unknown');
});
test('Advanced compares unique explicit entities, added fields and rendered offer values',()=>{
 const a=schema({'@type':'Offer','@id':offer,price:'10',priceCurrency:'EUR',sku:'SKU-OLD'});
 const b=schema({'@type':'Offer','@id':offer,price:'20',priceCurrency:'EUR',availability:'https://schema.org/InStock',sku:'SKU-NEW'});
 const rendered={...snapshot(b),text:'SKU-NEW',visibleOffers:[{id:offer,price:'21',currency:'EUR',availability:'OutOfStock',sku:'SKU-NEW'}]};
 const r=analyzeAdvancedEvidence(html(a),page,rendered);
 assert.ok(r.structured.rows.some(x=>x.field==='price'&&x.kind==='value-difference'));
 assert.ok(r.structured.rows.some(x=>x.field==='availability'&&x.kind==='field-added'));
 assert.ok(r.commercial.rows.some(x=>x.field==='price'&&x.kind==='value-difference'));
 assert.ok(r.commercial.rows.some(x=>x.field==='availability'&&x.kind==='value-difference'));
 assert.ok(!r.commercial.rows.some(x=>x.field==='priceCurrency'));
 assert.ok(r.contentFields.rows.some(x=>x.value==='SKU-NEW'));
});
test('partial JSON-LD or duplicated IDs cannot establish entity disappearance',()=>{
 const a=schema({'@type':'Offer','@id':offer,price:'10'});
 const r=analyzeAdvancedEvidence(html(a),page,snapshot('{'));
 assert.equal(r.structured.status,'partial');
 assert.ok(!r.structured.rows.some(x=>x.kind==='initial-only'));
 const b=schema({'@type':'Offer','@id':offer,price:'20'},{'@type':'Offer','@id':offer,price:'30'});
 assert.ok(analyzeAdvancedEvidence(html(a),page,snapshot(b)).structured.rows.some(x=>x.kind==='ambiguous-id'));
});
test('AEO matches explicit answer passages in rendered sections and reports form context without execution',()=>{
 const a=schema({'@type':'FAQPage','mainEntity':[{'@type':'Question',name:'How long?',acceptedAnswer:{'@type':'Answer',text:'Exactly two hours.'}}]},{'@type':'Article','@id':article,datePublished:'2025-01-01T10:00:00Z'});
 const r=analyzeAdvancedEvidence(html(a,'<h2>How long?</h2>'),page,snapshot(a,{
  questions:[{question:'How long?',answer:'Exactly two hours.'}],
  dates:[{itemId:article,properties:['datePublished'],value:'2025-01-01T11:00:00+01:00'}],
  formEvidence:[{name:'read',action:page+'?private=not-exported#x',method:'get',itemId:article}]
 }));
 assert.ok(r.answers.rows.some(x=>x.kind==='rendered-match-only'));
 assert.equal(r.dates.rows[0].kind,'match');
 assert.equal(r.formContext.rows[0].action,page);
 assert.deepEqual(r.formContext.rows[0].linkedEntityTypes,['Article']);
 assert.ok(!JSON.stringify(r.formContext).includes('not-exported'));
});
test('optional profiles respect policies and stop after protection without retries',async()=>{
 const calls=[];
 const robots={state:'ok',body:'User-agent: *\nDisallow:\nUser-agent: Googlebot\nDisallow: /'};
 const r=await inspectAgentProfiles(page,robots,{fetcher:async(url,options)=>{
   calls.push(options.headers['User-Agent']);
   assert.equal(options.redirect,'manual');
   return calls.length===1?new Response('<html><title>Public</title><main>Content</main></html>',{headers:{'content-type':'text/html'}}):new Response('',{status:403});
 }});
 assert.equal(calls.length,2);
 assert.ok(calls.every(x=>x.startsWith('LighthouseSeoGeoAudit/')));
 assert.equal(r.rows[0].kind,'policy-not-tested');
 assert.equal(r.status,'partial');
 assert.ok(r.rows.some(x=>x.kind==='stopped-after-protection'));
 const blocked=await inspectAgentProfiles(page,{state:'ok',body:'User-agent: *\nDisallow: /'},{fetcher:()=>{throw Error('must not fetch')}});
 assert.equal(blocked.requests,0);
});
test('date correlation only compares evidence for the audited URL and matching precision',()=>{
 const f=inspectFeed('<feed xmlns="http://www.w3.org/2005/Atom"><entry><link href="'+page+'"/><updated>2025-01-02T10:00:00Z</updated></entry><entry><link href="https://example.com/other"/><updated>2025-01-03T10:00:00Z</updated></entry></feed>');
 assert.equal(f.datedEntries.length,2);
 const s=inspectSitemap('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+page+'</loc><lastmod>2025-01-01T10:00:00Z</lastmod></url></urlset>',page);
 assert.deepEqual(s.pageLastmod,['2025-01-01T10:00:00Z']);
 const r=correlatePageDates(page,{}, {results:[{url:'feed.xml',inspection:f}]},{sitemaps:[{url:'map.xml',inspection:s}]});
 assert.equal(r.observations.length,2);
 assert.equal(r.differences.length,1);
});
test('resource failures are contextual evidence only and sensitive query strings are omitted',()=>{
 const lhr={audits:{'network-requests':{details:{items:[{url:page+'?secret=1',resourceType:'XHR',statusCode:500}]}}}};
 assert.equal(contentResourceEvidence(lhr,{}).status,'not-applicable');
 const r=contentResourceEvidence(lhr,{structured:{rows:[{id:offer,kind:'field-removed',field:'price'}]}});
 assert.equal(r.rows[0].url,page);assert.equal(r.causationEstablished,false);
 assert.equal(r.gaps.length,1);
});
test('Advanced HTML is bilingual, idempotent and escapes page evidence',()=>{
 const base='<html><body>Native report</body></html>';
 const r={structured:{status:'compared',rows:[{id:'<img onerror=alert(1)>',kind:'field-removed'}]}};
 const fr=embedAdvancedEvidence(base,r,'fr'),en=embedAdvancedEvidence(base,r,'en');
 assert.ok(fr.includes('Preuves complémentaires'));
 assert.ok(en.includes('Complementary SEO'));
 assert.ok(en.includes('&lt;img'));
 assert.ok(!en.includes('<img onerror'));
 assert.equal(embedAdvancedEvidence(fr,r,'fr'),fr);
});

test('product aggregate and variant evidence requires a unique explicit ID and comparable values',()=>{
 const product=page+'#p',group=page+'#group';
 const a=schema({'@type':'ProductGroup','@id':group,hasVariant:{'@id':product}},{'@type':'Product','@id':product,sku:'S1',isVariantOf:{'@id':page+'#other'},aggregateRating:{'@type':'AggregateRating',ratingValue:4.5,reviewCount:12}});
 const ev={products:[{id:product,sku:'S2',ratingValue:'4,5',reviewCount:'13'}]};
 const r=analyzeAdvancedEvidence(html(a),page,snapshot(a,ev)).productEvidence;
 assert.equal(r.rows.length,3);assert.equal(r.rows.find(x=>x.field==='ratingValue').kind,'match');assert.equal(r.rows.find(x=>x.field==='reviewCount').kind,'value-difference');
 assert.equal(r.variantRelations[0].variantId,product);
 const duplicate=analyzeAdvancedEvidence(html(a),page,snapshot(a,{products:[...ev.products,...ev.products]})).productEvidence;
 assert.equal(duplicate.rows.length,0);
 const unknown=analyzeAdvancedEvidence(html(a),page,snapshot(a,{products:[{id:product,ratingValue:'4.5/5',reviewCount:'13 reviews'}]})).productEvidence;
 assert.equal(unknown.rows.length,0);
});

test('Advanced evidence matches fresh parsing when reusing the navigation model',async()=>{
 const {modelForAudit}=await import('../packages/core/document.js');
 const a=schema({'@type':'Offer','@id':offer,price:'10'});
 const b=schema({'@type':'Offer','@id':offer,price:'20'});
 const source=html(a),rendered=snapshot(b);
 const artifacts={MainDocumentContent:source,URL:{finalDisplayedUrl:page}};
 const model=modelForAudit(artifacts);
 assert.deepEqual(analyzeAdvancedEvidence(source,page,rendered,{artifacts}),analyzeAdvancedEvidence(source,page,rendered));
 assert.equal(modelForAudit(artifacts),model);
 const other=html(b);
 assert.deepEqual(analyzeAdvancedEvidence(other,page,rendered,{artifacts}),analyzeAdvancedEvidence(other,page,rendered));
 assert.equal(modelForAudit(artifacts),model);
 assert.deepEqual(analyzeAdvancedEvidence(source,page,rendered,{artifacts:{MainDocumentContent:source,URL:{finalDisplayedUrl:'https://example.com/other'}}}),analyzeAdvancedEvidence(source,page,rendered));
});
