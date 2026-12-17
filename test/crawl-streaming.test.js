import test from 'node:test';
import assert from 'node:assert/strict';
import {crawlSite} from '../packages/core/site-crawl.js';
const page='https://example.com/';
test('streamed UTF-8 crawl preserves split characters and strips initial BOM',async()=>{
 const source='\uFEFF<html><head><title>Café — été</title></head><body><main>Une page française.</main></body></html>';
 const bytes=new TextEncoder().encode(source);
 const fetcher=async()=>new Response(new ReadableStream({start(controller){for(const byte of bytes)controller.enqueue(Uint8Array.of(byte));controller.close();}}),{headers:{'content-type':'text/html'}});
 const result=await crawlSite(page,{maxPages:1,maxDepth:0,fetcher});
 assert.equal(result.pages[0].title,'Café — été');
 assert.equal(result.pages[0].state,'ok');
 const whole=await crawlSite(page,{maxPages:1,maxDepth:0,fetcher:async()=>new Response(bytes,{headers:{'content-type':'text/html'}})});
 assert.deepEqual(result,whole);
});
test('streamed crawl keeps byte budget rather than character budget',async()=>{
 const bytes=new TextEncoder().encode('ééé');
 const result=await crawlSite(page,{maxPages:1,maxDepth:0,limits:{bytes:5},fetcher:async()=>new Response(bytes,{headers:{'content-type':'text/html'}})});
 assert.equal(result.pages[0].reason,'TOOL_SIZE_LIMIT');
});
