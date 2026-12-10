import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {collectEditorialEntities,compareEditorialEntities} from '../packages/core/editorial-coherence.js';
import {crawlSite} from '../packages/core/site-crawl.js';
import {siteSummary} from '../scripts/site-summary.js';
const origin='https://example.com';
const graph=(...nodes)=>({'@context':'https://schema.org','@graph':nodes});
const html=(data,link='')=>'<html><head><script type="application/ld+json">'+JSON.stringify(data)+'</script></head><body>'+link+'</body></html>';
const page=(path,data)=>{const finalUrl=origin+path;const c=collectEditorialEntities(documentModel(html(data),finalUrl));return {state:'ok',finalUrl,entities:c.entities,editorialEntityCoverage:c};};
const org=(fields={})=>({'@type':'Organization','@id':origin+'/#org',...fields});
const article=(fields={})=>({'@type':'Article','@id':origin+'/#article',...fields});
const ref=name=>({'@id':origin+'/#'+name});
test('repeated explicit identifiers on distinct pages expose name and profile differences',()=>{
 const r=compareEditorialEntities([page('/a',graph(org({name:'A',sameAs:'https://example.org/a'}))),page('/b',graph(org({name:'B',sameAs:'https://example.org/b'})))]);
 assert.equal(r.coverage.repeatedIdentifiers,1);
 assert.deepEqual(r.conflicts[0].reasons,['disjoint-sameAs-declarations','name-difference']);
 assert.deepEqual(r.conflicts[0].names,['A','B']);
});
test('compatible type subsets, overlapping profiles, missing fields and same-page declarations are not conflicts',()=>{
 const r=compareEditorialEntities([page('/a',graph(org({name:'A',sameAs:['https://example.org/a','https://example.org/b']}),org({name:'Alias'}))),page('/b',graph(org({'@type':['Organization','LocalBusiness'],sameAs:'https://example.org/a'})))]);
 assert.equal(r.conflicts.length,0);
 assert.equal(compareEditorialEntities([page('/a',graph(org({name:'A'}),org({name:'B'})))]).conflicts.length,0);
});
test('editorial author/publisher changes require complete disjoint explicit references',()=>{
 const a=page('/a',graph(article({author:[ref('alice'),ref('bob')],publisher:ref('publisher-a')})));
 const b=page('/b',graph(article({author:ref('charlie'),publisher:ref('publisher-b')})));
 assert.deepEqual(compareEditorialEntities([a,b]).conflicts[0].reasons,['disjoint-author-references','disjoint-publisher-references']);
 const c=page('/c',graph(article({author:[ref('alice'),ref('charlie')],publisher:{name:'Publisher'}})));
 assert.equal(compareEditorialEntities([a,c]).conflicts.length,0);
});
test('unsupported contexts and relative page-local ids do not create cross-page conflicts',()=>{
 const a=page('/a',graph(org(),{'@type':'Person','@id':'#person',name:'A'}));
 const b=page('/b',graph({'@context':'https://custom.example/context',...org({name:'B'})},{'@type':'Person','@id':'#person',name:'B'}));
 const r=compareEditorialEntities([a,b]);
 assert.equal(r.coverage.unsupportedContextRecords,1);
 assert.equal(r.conflicts.length,0);
});
test('identity extraction and pair comparison are bounded explicitly',()=>{
 const nodes=Array.from({length:201},(_,i)=>org({'@id':origin+'/#'+i}));
 const a=page('/a',graph(...nodes));
 assert.equal(a.entities.length,200);
 assert.equal(a.editorialEntityCoverage.partial,true);
 const repeated=Array.from({length:200},()=>org());
 const r=compareEditorialEntities([page('/a',graph(...repeated)),page('/b',graph(...repeated))]);
 assert.equal(r.coverage.comparisonLimited,true);
 assert.equal(r.coverage.pairComparisons,20000);
});
test('crawl reuses fetched pages and HTML renders escaped bilingual evidence',async()=>{
 const requests=[];
 const result=await crawlSite(origin+'/',{maxPages:2,maxDepth:1,fetcher:async url=>{
 requests.push(url);
 return new Response(url===origin+'/'?html(graph(org({name:'<img onerror=alert(1)>'})),'<a href="/b">B</a>'):html(graph(org({name:'B'}))),{headers:{'content-type':'text/html'}});
 }});
 assert.equal(requests.length,2);
 assert.equal(result.summary.entityConflicts,1);
 assert.equal(result.editorialEntityCoverage.pagesObserved,2);
 const fr=siteSummary(result,'fr'),en=siteSummary(result,'en');
 assert.ok(fr.includes('Identités éditoriales à examiner'));
 assert.ok(en.includes('Editorial identities to review'));
 assert.ok(en.includes('&lt;img'));
 assert.ok(!en.includes('<img onerror'));
});
