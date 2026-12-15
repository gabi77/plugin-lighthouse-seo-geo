import test from 'node:test';
import assert from 'node:assert/strict';
import * as fr from '../packages/core/document.js';
import * as en from '../packages/core/en/document.js';

for (const [locale,core] of [['fr',fr],['en',en]]) {
  test('indexed tags preserve order and independent arrays '+locale,()=>{
    const model=core.documentModel('<main><div>A</div><p>B</p><div>C</div></main>','https://example.com/');
    const divs=model.all('div');
    assert.deepEqual(divs,model.nodes.filter(n=>n.tagName==='div'));
    assert.equal(model.all('missing').length,0);
    divs.pop();
    assert.equal(model.all('div').length,2);
    assert.match(core.elementEvidence(model.all('div')[1]).selector,/div:nth-of-type\(2\)$/);
  });
  test('indexed definitions preserve ambiguity and local overrides '+locale,()=>{
    const graph=[{'@id':'#unique','@type':'Offer',price:10},{'@id':'#duplicate',price:1},{'@id':'#duplicate',price:2},{'@id':'#referenceOnly'}];
    const model=core.documentModel('<script type="application/ld+json">'+JSON.stringify(graph)+'</script>','https://example.com/');
    assert.deepEqual(model.dereference({'@id':'#unique',price:20}),{'@id':'#unique','@type':'Offer',price:20});
    for(const id of ['#duplicate','#referenceOnly','#missing']){
      const ref={'@id':id};
      assert.equal(model.dereference(ref),ref);
    }
    const second=core.documentModel('<p>Separate</p>','https://example.com/');
    const ref={'@id':'#unique'};
    assert.equal(second.dereference(ref),ref);
  });
}
