import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {geoRules as fr} from '../packages/core/rules.js';
import {geoRules as en} from '../packages/core/en/rules.js';

for (const [locale,rules] of [['fr',fr],['en',en]]) {
  test('ICU counts in '+locale,()=>{
    const run=(id,html)=>rules.find(r=>r.id===id).run(documentModel(html,'https://example.com/'),{}).items;
    for(const count of [1,2,100]){
      const media=run('geo-multimodal-readiness','<img src="/a.png">'.repeat(count)+'<video src="/a.mp4"></video>'.repeat(count));
      assert.ok(media[0].observation.startsWith(count+' image'+(count===1?'':'s')+' —'));
      const video=locale==='fr'?'vidéo':'video';
      assert.ok(media[1].observation.startsWith(count+' '+video+(count===1?'':'s')+' —'));
      const main=run('geo-main-content-readiness','<main><h1>Title</h1></main>'.repeat(count));
      assert.ok(main[1].observation.startsWith(count+' '+(locale==='fr'?'titre':'heading')+(count===1?'':'s')+' H1'));
    }
  });
}
