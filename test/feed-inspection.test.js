import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {inspectFeed,feedDate,FEED_XML_LIMITS} from '../packages/core/feed-inspection.js';
import {inspectDeclaredFeeds,FEED_FETCH_LIMITS} from '../packages/core/feed-collection.js';
import {embedFeedReport} from '../scripts/feed-report.js';

const now=Date.parse('2026-12-10T12:00:00Z');
const rss=items=>'<rss version="2.0"><channel>'+items+'</channel></rss>';
const item=(id,date)=>'<item><guid>'+id+'</guid><pubDate>'+date+'</pubDate></item>';
const atom=items=>'<feed xmlns="http://www.w3.org/2005/Atom">'+items+'</feed>';
const page='https://example.com/article';
const declared=(...feeds)=>({status:'discovered',feeds});
const feed=(url,format='rss')=>({url,format,sameOrigin:true});
const response=(body,headers={'content-type':'application/rss+xml'})=>new Response(body,{status:200,headers});

test('RSS counts duplicate identifiers, missing and future dates separately',()=>{
  const report=inspectFeed(rss(item('a','Wed, 09 Dec 2026 12:00:00 GMT')+item('a','Fri, 11 Dec 2026 12:00:00 GMT')+'<item/>'),{now});
  assert.equal(report.status,'inspected');
  assert.equal(report.entries,3);assert.equal(report.duplicateIdentifiers,1);
  assert.equal(report.missingIdentifiers,1);assert.equal(report.missingDates,1);
  assert.equal(report.futureDates,1);assert.equal(report.publicationAgeDays,1);
  assert.equal(report.newestUpdate,null);
});
test('Atom uses namespace-aware direct children and separates publication and update',()=>{
  const r=inspectFeed(atom('<entry><id>urn:one</id><published>2026-12-08T12:00:00Z</published><updated>2026-12-09T14:00:00+02:00</updated><content><updated>2099-01-01T00:00:00Z</updated></content></entry>'),{now});
  assert.equal(r.status,'inspected');assert.equal(r.entries,1);
  assert.equal(r.publicationAgeDays,2);assert.equal(r.updateAgeDays,1);
  assert.equal(r.futureDates,0);
});
test('date syntax does not silently normalize invalid calendar dates',()=>{
  for(const date of ['2026-02-29T12:00:00Z','2026-12-10T25:00:00Z','2026-12-10T12:00:00','2026-12-10T12:00:00+99:00'])assert.equal(feedDate(date,'iso'),null);
  assert.equal(feedDate('31 Feb 2026 12:00:00 GMT','rss'),null);
  assert.equal(feedDate('10 Dec 2026 13:00:00 +0100','rss'),now);
  assert.equal(feedDate('2026-12-10T12:00:00Z','iso'),now);
});
test('malformed, unsupported, DTD and truncated XML never supply freshness conclusions',()=>{
  assert.equal(inspectFeed('<rss version="2.0"><channel>',{now}).reason,'malformed-xml');
  assert.equal(inspectFeed('<html/>',{now}).reason,'unsupported-feed-format');
  assert.equal(inspectFeed('<!DOCTYPE rss SYSTEM "https://example.net/entity">'+rss(''),{now}).reason,'doctype-not-supported');
  assert.equal(inspectFeed('<rss version="2.0"/>',{now}).status,'invalid-structure');
  const limited=inspectFeed(rss(item('a','10 Dec 2026 12:00:00 GMT')+item('b','10 Dec 2026 12:00:00 GMT')),{now,limits:{...FEED_XML_LIMITS,entries:1}});
  assert.equal(limited.reason,'entry-limit');assert.equal(limited.newestPublication,undefined);
});
test('network collection deduplicates URLs, refuses external origins and checks format mismatch',async()=>{
  const calls=[];
  const r=await inspectDeclaredFeeds(declared(feed('https://example.com/feed'),feed('https://example.com/feed','atom'),feed('https://external.test/rss')),page,{now,fetcher:async(url,options)=>{calls.push(url);assert.equal(options.redirect,'manual');return response(rss(item('a','10 Dec 2026 12:00:00 GMT')));}});
  assert.deepEqual(calls,['https://example.com/feed']);
  assert.equal(r.results[0].status,'inspected');assert.equal(r.results[1].formatMismatch,true);
  assert.equal(r.results[2].reason,'outside-origin');assert.equal(r.status,'partial');
});
test('network redirects stay same-origin and HTTP status is distinguished from missing evidence',async()=>{
  const calls=[];
  const r=await inspectDeclaredFeeds(declared(feed('https://example.com/a'),feed('https://example.com/b')),page,{now,fetcher:async url=>{calls.push(url);return url.endsWith('/a')?new Response(null,{status:302,headers:{location:'https://external.test/feed'}}):new Response(null,{status:404});}});
  assert.equal(calls.length,2);assert.equal(r.results[0].reason,'redirect-outside-origin-or-invalid');
  assert.equal(r.results[1].status,'absent');assert.equal(r.results[1].httpStatus,404);
});
test('bounded collection handles gzip, HTML responses, limits and stalled requests',async()=>{
  const xml=rss(item('a','10 Dec 2026 12:00:00 GMT'));
  const r=await inspectDeclaredFeeds(declared(feed('https://example.com/a'),feed('https://example.com/b'),feed('https://example.com/c')),page,{now,fetcher:async url=>url.endsWith('/a')?response(gzipSync(xml)):url.endsWith('/b')?response('<html/>',{'content-type':'text/html'}):response('x'.repeat(1025)),limits:{...FEED_FETCH_LIMITS,bytes:1024}});
  assert.equal(r.results[0].inspection.entries,1);assert.equal(r.results[1].reason,'html-or-challenge');assert.equal(r.results[2].reason,'transfer-size-limit');
  const keepAlive=setTimeout(()=>{},100);
  try{
    const timeout=await inspectDeclaredFeeds(declared(feed('https://example.com/a')),page,{fetcher:()=>new Promise(()=>{}),limits:{...FEED_FETCH_LIMITS,requestMs:10,budgetMs:50}});
    assert.equal(timeout.results[0].reason,'request-timeout');
  }finally{clearTimeout(keepAlive);}
});
test('HTML report escapes untrusted evidence, is bilingual and distinguishes Basic',()=>{
  const html='<html><body>Native report</body></html>';
  const discovery={status:'discovered',feeds:[{url:'https://example.com/<script>',title:'<img onerror=alert(1)>',format:'rss',sameOrigin:true}]};
  const fr=embedFeedReport(html,discovery,undefined,'fr');
  assert.ok(fr.includes('Non effectuée (Basic)'));assert.ok(fr.includes('&lt;img'));
  assert.ok(!fr.includes('<img onerror'));assert.ok(!fr.includes('<script>'));
  const en=embedFeedReport(html,discovery,{status:'completed',requests:1,results:[]},'en');
  assert.ok(en.includes('GEO — RSS and Atom feeds'));assert.ok(en.includes('Native report'));
  assert.equal(embedFeedReport(fr,discovery,undefined,'fr'),fr);
});

test('feed redirect cycles stop without issuing a duplicate HTTP request',async()=>{
 const calls=[];
 const r=await inspectDeclaredFeeds(declared(feed('https://example.com/a')),page,{now,fetcher:async url=>{
   calls.push(url);
   return new Response(null,{status:302,headers:{location:url.endsWith('/a')?'/b':'/a#fragment'}});
 }});
 assert.deepEqual(calls,['https://example.com/a','https://example.com/b']);
 assert.equal(r.requests,2);
 assert.equal(r.results[0].reason,'redirect-limit');
 assert.equal(r.status,'partial');
});
