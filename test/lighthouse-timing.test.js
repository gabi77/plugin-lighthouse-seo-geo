import test from 'node:test';
import assert from 'node:assert/strict';
import {lighthouseTiming} from '../scripts/lighthouse-timing.js';

test('extracts valid entries and classifies known custom audits without summing nested timings',()=>{
 const lhr={timing:{entries:[
  {name:'lh:audit:seo-title-details',duration:2,startTime:100},
  {name:'lh:audit:aeo-faq-consistency',duration:3},
  {name:'lh:audit:document-title',duration:1},
  {name:'lh:gather:SeoGeoPage',duration:500},
  {name:'invalid',duration:-1},
  {name:'nonfinite',duration:NaN}
 ]}};
 const original=structuredClone(lhr);
 const result=lighthouseTiming(lhr);
 assert.equal(result.status,'observed');
 assert.equal(result.entries.length,4);
 assert.deepEqual(result.customAudits,[{id:'seo-title-details',owner:'seo',durationMs:2},{id:'aeo-faq-consistency',owner:'aeo',durationMs:3}]);
 assert.deepEqual(lhr,original);
});
test('missing or invalid timings remain unavailable',()=>{
 for(const lhr of [{},{timing:{entries:[]}},{timing:{entries:[null,{name:'bad',duration:Infinity}]}}]){
   assert.deepEqual(lighthouseTiming(lhr),{status:'unavailable',entries:[],customAudits:[]});
 }
});
