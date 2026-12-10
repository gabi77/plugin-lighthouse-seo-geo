import test from 'node:test';
import assert from 'node:assert/strict';
import {parse} from 'parse5';
import {webMcpExposureContext, webMcpDeclarationDrift} from '../packages/core/webmcp-declaration-drift.js';
import {embedWebMcpObservation} from '../scripts/webmcp-report.js';

test('WebMCP exposure context distinguishes collected frames and missing frame identifiers',()=>{
  const artifact={isSupported:true,tools:[{frameId:'a'},{frameId:'a'},{frameId:'b'},{},{frameId:' '}]};
  const result=webMcpExposureContext(artifact);
  assert.deepEqual(result,{status:'partial',frameCount:2,toolsWithUnknownFrame:2,securityAnnotations:'not-collected'});
  assert.ok(!JSON.stringify(result).includes('frameId'));
  assert.equal(webMcpExposureContext({isSupported:true,tools:[]}).status,'not-applicable');
  assert.equal(webMcpExposureContext({isSupported:true,tools:[{frameId:'a'}]}).status,'observed');
});
test('WebMCP exposure context does not infer unavailable evidence or compare truncated sets',()=>{
  for(const artifact of [undefined,{}, {isSupported:false,tools:[]},{isSupported:true}]){
    const result=webMcpExposureContext(artifact);
    assert.equal(result.status,'unverified');
    assert.equal(result.frameCount,null);
    assert.equal(result.securityAnnotations,'not-collected');
  }
  assert.equal(webMcpExposureContext({isSupported:true,tools:Array(1001).fill({frameId:'a'})}).reason,'tool-collection-limit');
  const observation=webMcpDeclarationDrift({WebMCP:{isSupported:true,tools:[{frameId:'a'}]}});
  assert.equal(observation.status,'unverified');
  assert.equal(observation.exposureContext.frameCount,1);
});
const html='<!doctype html><html><body><main>Native report</main></body></html>';
const malicious='</th><script>alert(1)</script><img src=x onerror=alert(1)>';
const observation={status:'partial',browserWebMcpSupported:true,ambiguousNames:1,changes:[{name:malicious,kind:'rendered-only'}],exposureContext:{status:'observed',frameCount:2,toolsWithUnknownFrame:0,securityAnnotations:'not-collected'}};
for(const [lang,title,reason] of [['fr','WebMCP — observation complémentaire','HTML initial indisponible'],['en','WebMCP — complementary observation','Initial HTML unavailable']]){
  test(lang+' appendix localizes evidence, escapes page names, and preserves native HTML',()=>{
    const report=embedWebMcpObservation(html,observation,lang);
    assert.ok(report.includes(title));
    assert.ok(report.includes('<main>Native report</main>'));
    assert.ok(report.includes('&lt;script&gt;'));
    assert.ok(!report.includes(malicious));
    assert.ok(report.endsWith('</body></html>'));
    const stack=[parse(report)];
    while(stack.length){const node=stack.pop();assert.notEqual(node.tagName,'script');assert.notEqual(node.tagName,'img');stack.push(...(node.childNodes||[]));}
    assert.equal(embedWebMcpObservation(report,observation,lang),report);
    assert.equal(embedWebMcpObservation('fragment',observation,lang),'fragment');
    const unavailable=embedWebMcpObservation(html,{status:'unverified',reasons:['initial-html-unavailable'],changes:[]},lang);
    assert.ok(unavailable.includes(reason));
  });
}
