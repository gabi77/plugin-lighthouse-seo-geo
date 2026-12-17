import test from 'node:test';
import assert from 'node:assert/strict';
import {declarationRoot} from '../packages/core/declaration-root.js';
import {modelForAudit} from '../packages/core/document-model.js';
import {discoverFeeds,FEED_DISCOVERY_LIMITS} from '../packages/core/feed-discovery.js';
import {webMcpDeclarationDrift} from '../packages/core/webmcp-declaration-drift.js';
const page='https://example.com/page';
const html='<base href="/news/"><link rel="alternate" type="application/rss+xml" href="rss"><template><link rel="alternate" type="application/atom+xml" href="ignored"><form toolname="ignored"></form></template><form toolname="read" tooldescription="Read"></form>';
test('share exact navigation root and preserve both declaration diagnostics',()=>{
 const artifacts={MainDocumentContent:html,URL:{finalDisplayedUrl:page},Inputs:{forms:[]}};
 const getRoot=declarationRoot(artifacts);
 const plain=getRoot();
 assert.equal(getRoot(),plain);
 const model=modelForAudit(artifacts);
 const cached=declarationRoot(artifacts);
 assert.equal(cached(),model.root);
 for(const reader of [getRoot,cached]){
  assert.deepEqual(discoverFeeds(html,page,{getRoot:reader}),discoverFeeds(html,page));
  assert.deepEqual(webMcpDeclarationDrift(artifacts,{getRoot:reader}),webMcpDeclarationDrift(artifacts));
  assert.deepEqual(discoverFeeds(html,page,{getRoot:reader,limits:{...FEED_DISCOVERY_LIMITS,nodes:1}}),discoverFeeds(html,page,{limits:{...FEED_DISCOVERY_LIMITS,nodes:1}}));
 }
 const changed={...artifacts,MainDocumentContent:'<p>different</p>'};
 assert.notEqual(declarationRoot(changed)(),model.root);
});
test('oversized and missing input still bypass parsing',()=>{
 const getRoot=()=>{throw Error('must not parse');};
 const large='x'.repeat(5_000_001);
 assert.equal(discoverFeeds(large,page,{getRoot}).reason,'initial-html-limit');
 assert.ok(webMcpDeclarationDrift({MainDocumentContent:large},{getRoot}).reasons.includes('initial-html-limit'));
 assert.equal(discoverFeeds(undefined,page,{getRoot}).reason,'initial-html-unavailable');
});
