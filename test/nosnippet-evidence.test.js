import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {geoRules as fr} from '../packages/core/rules.js';
import {geoRules as en} from '../packages/core/en/rules.js';

const context={response:{statusCode:200,responseHeaders:[]}};
for(const [locale,rules] of [['fr',fr],['en',en]]){
  test('nosnippet evidence '+locale,()=>{
    const m=documentModel('<main><div data-nosnippet>Prix &amp; <strong>conditions</strong><script>ignored</script></div><div data-nosnippet>'+ '😀'.repeat(250)+'</div><span data-nosnippet></span></main>','https://example.com/');
    const run=id=>rules.find(r=>r.id===id).run(m,context).items;
    const rows=run('geo-snippet-controls').filter(r=>r.directive==='data-nosnippet');
    assert.equal(rows.length,3);
    assert.equal(rows[0].textExcerpt,'Prix & conditions');
    assert.match(rows[0].selector,/div:nth-of-type\(1\)$/);
    assert.match(rows[1].selector,/div:nth-of-type\(2\)$/);
    assert.equal(Array.from(rows[1].textExcerpt).length,240);
    assert.equal(rows[1].excerptTruncated,true);
    assert.equal(rows[2].textExcerpt,'');
    assert.equal(rows[0].line,1);
    const refs=run('geo-bing-grounding-controls').filter(r=>r.directive==='data-nosnippet');
    assert.equal(refs.length,1);
    assert.equal(refs[0].relatedAuditId,'geo-snippet-controls');
    assert.equal(refs[0].elementCount,3);
    assert.equal(refs[0].textExcerpt,undefined);
  });
}
