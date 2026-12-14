import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel,elementEvidence} from '../packages/core/document.js';
import {seoRules as fr} from '../packages/core/rules.js';
import {seoRules as en} from '../packages/core/en/rules.js';

const model=documentModel('<title>Title</title><main><h1>One</h1><h1>Two</h1></main>','https://example.com/');
test('structural evidence distinguishes same-line sibling elements',()=>{
  const nodes=model.all('h1');
  assert.equal(elementEvidence(nodes[0]).line,1);
  assert.equal(elementEvidence(nodes[1]).line,1);
  assert.match(elementEvidence(nodes[0]).selector,/h1:nth-of-type\(1\)$/);
  assert.match(elementEvidence(nodes[1]).selector,/h1:nth-of-type\(2\)$/);
  assert.deepEqual(elementEvidence(null),{tagName:null,selector:null,line:null});
});
for(const [locale,rules] of [['fr',fr],['en',en]]){
  test('heading rows retain display and structured location '+locale,()=>{
    const result=rules.find(r=>r.id==='seo-heading-structure').run(model,{});
    assert.equal(result.items.length,2);
    assert.deepEqual(result.items.map(r=>r.selector),model.all('h1').map(n=>elementEvidence(n).selector));
    assert.ok(result.items.every(r=>r.tagName==='h1'&&r.line===1&&typeof r.element==='string'));
  });
}
