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

test('translated ICU patterns preserve parameter names and plural branches',async()=>{
  const {readFileSync}=await import('node:fs');
  const {IntlMessageFormat}=await import('intl-messageformat');
  const dictionary=JSON.parse(readFileSync(new URL('../packages/core/i18n/en.json',import.meta.url),'utf8'));
  const patterns=Object.entries(dictionary).filter(([source])=>source.includes(', plural,'));
  assert.ok(patterns.length>=5);
  const contract=elements=>elements.flatMap(element=>{
    if(!element||typeof element!=='object')return [];
    if(element.type===0||element.type===7)return [];
    return [{type:element.type,value:element.value,offset:element.offset??null,pluralType:element.pluralType??null,
      options:element.options?Object.fromEntries(Object.entries(element.options).sort(([a],[b])=>a.localeCompare(b)).map(([key,option])=>[key,contract(option.value)])):null}];
  }).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  for(const [source,target] of patterns){
    const french=new IntlMessageFormat(source,'fr-FR');
    const english=new IntlMessageFormat(target,'en-US');
    assert.deepEqual(contract(french.getAst()),contract(english.getAst()),source);
    for(const count of [0,1,2,100]){
      const values={count,length:count,missingSource:count,noPoster:count,noSource:count};
      for(const formatter of [french,english]){
        const output=formatter.format(values);
        assert.equal(typeof output,'string');
        assert.ok(output.includes(String(count)),source);
        assert.ok(!output.includes('{count}'),source);
      }
    }
  }
});
