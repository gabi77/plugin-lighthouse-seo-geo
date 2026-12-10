import test from 'node:test';
import assert from 'node:assert/strict';
import {discoverFeeds, FEED_DISCOVERY_LIMITS} from '../packages/core/feed-discovery.js';
import {findingsReport} from '../scripts/findings.js';

const page='https://example.com/articles/current';
const link=(type,href,title='')=>'<link rel="alternate" type="application/'+type+'+xml" href="'+href+'" title="'+title+'">';
test('discovers RSS and Atom declared by alternate links, honoring document base and case',()=>{
  const html='<head><base href="/news/">'+link('rss','rss.xml','News')+'<link rel="ALTERNATE" type="APPLICATION/ATOM+XML" href="https://feeds.example.net/atom.xml"></head>';
  const report=discoverFeeds(html,page);
  assert.equal(report.status,'discovered');
  assert.deepEqual(report.feeds,[
    {format:'rss',url:'https://example.com/news/rss.xml',title:'News',sameOrigin:true},
    {format:'atom',url:'https://feeds.example.net/atom.xml',title:'',sameOrigin:false}
  ]);
  assert.equal(report.networkChecked,false);
});
test('does not confuse translated pages, canonical links, anchors, templates or comments with feed declarations',()=>{
  const report=discoverFeeds('<link rel="alternate" hreflang="en" href="/en"><link rel="canonical" type="application/rss+xml" href="/rss"><a rel="alternate" type="application/rss+xml" href="/rss">RSS</a><template>'+link('rss','/inert')+'</template><!-- '+link('rss','/comment')+' -->',page);
  assert.equal(report.status,'not-declared');
  assert.deepEqual(report.feeds,[]);
});
test('deduplicates equivalent URLs while preserving first declaration and feed formats',()=>{
  const report=discoverFeeds(link('rss','/feed#one','First')+link('rss','https://example.com/feed#two','Second')+link('atom','/feed'),page);
  assert.equal(report.duplicateDeclarations,1);
  assert.equal(report.feeds.length,2);
  assert.equal(report.feeds[0].title,'First');
  assert.equal(report.feeds[0].url,'https://example.com/feed');
});
test('invalid URLs remain partial without reporting embedded credentials',()=>{
  const report=discoverFeeds(link('rss','')+link('atom','javascript:noop()')+link('rss','https://user:pass@example.com/feed')+link('rss','/valid'),page);
  assert.equal(report.status,'partial');
  assert.equal(report.invalidDeclarations,3);
  assert.equal(report.feeds.length,1);
  assert.ok(!JSON.stringify(report).includes('user:pass'));
});
test('missing evidence or exhausted collection limits never imply no feeds',()=>{
  assert.equal(discoverFeeds(undefined,page).reason,'initial-html-unavailable');
  assert.equal(discoverFeeds('',undefined).reason,'page-url-unavailable');
  assert.equal(discoverFeeds('abcdef',page,{limits:{...FEED_DISCOVERY_LIMITS,htmlChars:5}}).reason,'initial-html-limit');
  const limited=discoverFeeds(link('rss','/a')+link('atom','/b'),page,{limits:{...FEED_DISCOVERY_LIMITS,declarations:1}});
  assert.equal(limited.status,'unverified');
  assert.deepEqual(limited.feeds,[]);
  assert.equal(limited.reason,'declaration-limit');
});
test('findings reports discovery without adding a scored or custom audit',()=>{
  const lhr={audits:{},lighthouseVersion:'13.6.0',finalDisplayedUrl:page};
  const report=findingsReport(lhr,{MainDocumentContent:link('rss','/feed')});
  assert.equal(report.audits.length,0);
  assert.equal(report.feedDiscovery.status,'discovered');
  assert.equal(report.feedDiscovery.networkChecked,false);
});
