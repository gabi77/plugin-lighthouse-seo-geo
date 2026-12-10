import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeSiteRelations} from '../packages/core/site-relations.js';
import {compareSite} from '../scripts/site-comparison.js';
import {inspectFeed} from '../packages/core/feed-inspection.js';
import {compareFeedCoverage} from '../packages/core/feed-coherence.js';
const origin='https://example.com', u=p=>origin+p;
const page=(p,canonical=[],hreflang=[])=>({state:'ok',url:u(p),finalUrl:u(p),canonical:canonical.map(u),hreflang:hreflang.map(([language,path])=>({language,url:u(path)})),declarations:[]});
test('canonical graph reports multi-hop chains and cycles but not a self canonical or single hop',()=>{
 const chain=analyzeSiteRelations([page('/a',['/b']),page('/b',['/c']),page('/c',['/c'])],origin);
 assert.deepEqual(chain.canonicalPaths,[{source:u('/a'),path:[u('/a'),u('/b'),u('/c')],status:'self-terminal',kind:'chain'}]);
 const cycle=analyzeSiteRelations([page('/a',['/b']),page('/b',['/a'])],origin);
 assert.equal(cycle.canonicalPaths.length,2);
 assert.ok(cycle.canonicalPaths.every(x=>x.kind==='cycle'));
});
test('canonical graph leaves unfetched and conflicting targets unverified',()=>{
 const p=[page('/a',['/b']),page('/b',['/c'])];
 assert.equal(analyzeSiteRelations(p,origin).canonicalPaths[0].status,'unverified');
 assert.equal(analyzeSiteRelations([...p,page('/c',['/d','/e'])],origin).canonicalPaths[0].status,'ambiguous-declaration');
 assert.equal(analyzeSiteRelations([page('/a',['/b']),page('/b',['/b'])],origin).canonicalPaths.length,0);
});
test('hreflang reciprocal clusters compare shared language assignments and report ambiguous language targets',()=>{
 const a=page('/a',[],[['fr','/a'],['en','/b'],['de','/d']]);
 const b=page('/b',[],[['FR','/a'],['en','/b'],['de','/e']]);
 const r=analyzeSiteRelations([a,b],origin);
 assert.equal(r.languageDifferences.length,1);
 assert.equal(r.languageDifferences[0].language,'de');
 assert.equal(r.languageDifferences[0].kind,'reciprocal-cluster-assignment-difference');
 const dup=analyzeSiteRelations([page('/a',[],[['en','/b'],['EN','/c']])],origin);
 assert.equal(dup.languageDifferences[0].kind,'multiple-targets-for-language');
 assert.equal(analyzeSiteRelations([page('/a',[],Array.from({length:101},(_,i)=>['en','/'+i]))],origin).coverage.alternateLimitedPages,1);
});
test('baseline comparison ignores set ordering and reports metadata changes only on comparable pages',()=>{
 const a={startUrl:u('/'),assessments:[{url:u('/'),state:'ok',canonical:[u('/a'),u('/b')]}],pages:[{...page('/'),title:'Old',description:'Same',hreflang:[{language:'EN',url:u('/en')},{language:'fr',url:u('/')}]}]};
 const b=structuredClone(a);b.assessments[0].canonical.reverse();b.pages[0].title='New';b.pages[0].hreflang.reverse();b.pages[0].hreflang[1].language='en';
 assert.deepEqual(compareSite(a,b).changes.map(c=>c.field),['title']);
 assert.equal(compareSite({...a,pages:undefined},b).metadataComparisonAvailable,false);
 b.pages[0].finalUrl=u('/redirect');assert.deepEqual(compareSite(a,b).metadataUnverified,[u('/')]);
});
test('feed URL samples retain absolute RSS and Atom content links only',()=>{
 const rss=inspectFeed('<rss version="2.0"><channel><item><link>https://example.com/a#x</link></item><item><link>/relative</link></item><item><link>https://user:pass@example.com/private</link></item></channel></rss>');
 assert.deepEqual(rss.linkSample,[u('/a')]);
 const atom=inspectFeed('<feed xmlns="http://www.w3.org/2005/Atom"><entry><link href="https://example.com/a"/><link rel="enclosure" href="https://example.com/audio"/><link rel="alternate" type="application/json" href="https://example.com/json"/></entry></feed>');
 assert.deepEqual(atom.linkSample,[u('/a')]);
});
test('feed correspondence uses positive sitemap samples and observed crawl only',()=>{
 const inspection={status:'completed',results:[{url:u('/rss'),inspection:{status:'inspected',linkSample:[u('/a'),u('/b'),'https://other.example/x']}}]};
 const files={sitemaps:[{url:u('/map.xml'),inspection:{kind:'urlset',state:'parsed',sample:[u('/a')],entryCount:50}}]};
 const r=compareFeedCoverage(inspection,{origin,pages:[{...page('/a',['/a']),status:200}]},files);
 assert.equal(r.sampledLinks,3);assert.equal(r.sitemapSampleMatches,1);assert.equal(r.crawlMatches,1);
 assert.equal(r.externalLinks,1);assert.equal(r.rows[1].sitemapEvidence,'unverified');assert.equal(r.rows[1].crawlEvidence,'unverified');
 assert.equal(compareFeedCoverage(undefined,{origin,pages:[]},files).status,'unverified');
});
