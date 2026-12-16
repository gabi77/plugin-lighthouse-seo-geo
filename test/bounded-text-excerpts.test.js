import test from 'node:test';
import assert from 'node:assert/strict';
import * as fr from '../packages/core/document.js';
import * as en from '../packages/core/en/document.js';

for(const [locale,core] of [['fr',fr],['en',en]]){
  test('bounded excerpts preserve normalization and Unicode boundaries '+locale,()=>{
    const fixtures=['','  A  <b>B</b> C  ','A<!--comment-->B','A<script>ignored</script>B','A&nbsp;<span> </span>B','😀'.repeat(241),'x'.repeat(240)+'   ','x'.repeat(239)+' <b>😀</b>','<div>one</div><div>two</div>','<style>ignored</style><template>ignored</template><noscript>ignored</noscript>'];
    for(const html of fixtures){
      const node=core.documentModel('<main>'+html+'</main>','https://example.com/').all('main')[0];
      const legacy=Array.from(core.clean(core.text(node)));
      for(const limit of [0,1,2,239,240,241,500]){
        assert.deepEqual(core.boundedTextExcerpt(node,limit),{textExcerpt:legacy.slice(0,limit).join(''),excerptTruncated:legacy.length>limit},JSON.stringify({html,limit}));
      }
    }
  });
  test('bounded traversal does not visit remaining subtree after truncation '+locale,()=>{
    const node={nodeName:'main',childNodes:[{nodeName:'#text',value:'a'.repeat(241)},{get nodeName(){throw Error('Unexpected traversal');}}]};
    assert.deepEqual(core.boundedTextExcerpt(node),{textExcerpt:'a'.repeat(240),excerptTruncated:true});
    assert.throws(()=>core.boundedTextExcerpt(node,-1),RangeError);
  });
}
