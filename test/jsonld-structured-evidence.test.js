import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {detailedSeoRules as fr} from '../packages/core/detailed-rules.js';
import {detailedSeoRules as en} from '../packages/core/en/detailed-rules.js';
const ld=value=>'<script type="application/ld+json">'+JSON.stringify(value)+'</script>';
const url='https://example.com/product';
for(const [locale,rules] of [['fr',fr],['en',en]]){
  const run=(id,html)=>rules.find(r=>r.id===id).run(documentModel(html,url),{});
  test('JSON-LD property evidence '+locale,()=>{
    const result=run('seo-product-required-fields',ld({'@context':'https://schema.org','@type':'Product',offers:{'@type':'Offer',price:12}}));
    assert.equal(result.score,0);
    const row=result.items[0];
    assert.equal(row.jsonLdEntityPath,'JSON-LD[0]$');
    assert.equal(row.jsonLdPropertyPath,'JSON-LD[0]$.name');
    assert.deepEqual(row.entityTypes,['Product']);
    assert.equal(row.schemaContextSupported,true);
    assert.equal(row.line,1);
    assert.match(row.selector,/script:nth-of-type\(1\)$/);
  });
  test('cross-script Offer evidence '+locale,()=>{
    const html=ld({'@context':'https://schema.org','@type':'Product',name:'Example',offers:{'@id':'#offer'}})+'\n'+ld({'@context':'https://schema.org','@type':'Offer','@id':'#offer',price:0,priceCurrency:'EUR'});
    const result=run('seo-product-offer-prices',html);
    assert.equal(result.score,1);
    const row=result.items[0];
    assert.equal(row.jsonLdEntityPath,'JSON-LD[1]$');
    assert.equal(row.jsonLdPropertyPath,'JSON-LD[1]$.price');
    assert.deepEqual(row.entityTypes,['Offer']);
    assert.equal(row.line,2);
    assert.match(row.selector,/script:nth-of-type\(2\)$/);
    assert.equal(row.jsonLdDisplayPrefix,undefined);
  });
  test('unsupported context remains partial '+locale,()=>{
    const result=run('seo-product-required-fields',ld({'@context':'https://example.com/context','@type':'Product'}));
    assert.equal(result.score,null);
    assert.equal(result.items[0].schemaContextSupported,false);
    assert.equal(result.items[0].jsonLdPropertyPath,'JSON-LD[0]$');
  });
}
