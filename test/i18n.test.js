import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seoRules,geoRules,makeAudit} from '../packages/core/index.js';
import {seoRules as enSeo,geoRules as enGeo} from '../packages/core/en/rules.js';
import {documentModel} from '../packages/core/document.js';
import {documentModel as englishModel} from '../packages/core/en/document.js';
import {getFormatted} from 'lighthouse/shared/localization/format.js';
import {findingsReport} from '../scripts/findings.js';
test('every rule has translated metadata and the same score semantics in both languages', () => {
  for (const fixture of ['good','bad']) {
    const html=readFileSync(new URL(`./fixtures/${fixture}.html`,import.meta.url),'utf8');
    const fr=documentModel(html,'https://example.com/page'); const en=englishModel(html,'https://example.com/page');
    for(const [i,r] of [...seoRules,...geoRules].entries()) {
      const translated=[...enSeo,...enGeo][i];
      assert.equal(r.id,translated.id); assert.equal(r.weight,translated.weight);
      assert.notEqual(r.title,translated.title,r.id);
      const a=r.run(fr,{response:{statusCode:200,responseHeaders:[]}});
      const b=translated.run(en,{response:{statusCode:200,responseHeaders:[]}});
      for(const key of ['score','scoreDisplayMode']) assert.equal(a[key],b[key],`${r.id} ${key}`);
    }
  }
});
test('native Lighthouse localization formats plugin metadata in French and English',()=>{
  const meta=makeAudit(seoRules[0]).meta;
  assert.match(getFormatted(meta.title,'fr'),/titre HTML/);
  assert.match(getFormatted(meta.title,'en-US'),/HTML title/);
});
test('concurrent audit languages do not translate or contaminate page evidence', async()=>{
  const Audit=makeAudit(seoRules[0]);
  const artifacts={MainDocumentContent:'<title>Été : contenu français</title>',URL:{finalDisplayedUrl:'https://example.com/'}};
  const [fr,en]=await Promise.all(['fr','en-US'].map(locale=>Audit.audit({...artifacts,settings:{locale}},{})));
  assert.equal(fr.details.headings[0].label,'Priorité'); assert.equal(en.details.headings[0].label,'Priority');
  assert.match(en.details.items[0].observation,/Été : contenu français/);
  assert.match(en.details.items[0].correction,/unique, descriptive/);
});
test('English coverage preserves stable machine codes and recognizes unverified findings',()=>{
  const report=findingsReport({configSettings:{locale:'en-US'},audits:{x:{id:'geo-test',scoreDisplayMode:'informative',details:{items:[{priority:'Unverified'}]}}}});
  assert.equal(report.coverage.partiel,1); assert.equal(report.language,'en'); assert.match(report.scope,/Public/);
});

test('generated English rules translate the entity fallback label',()=>{
  const html='<script type="application/ld+json">{"@context":"https://schema.org","@type":"Article","datePublished":"2026-01-01","dateModified":"2026-01-02"}</script>';
  const model=englishModel(html,'https://example.com/');
  const rule=enGeo.find(r=>r.id==='geo-date-signals');
  const result=rule.run(model,{});
  assert.ok(result.items.length>0);
  assert.ok(result.items.every(item=>item.element!=='Entité'));
  const dictionary=JSON.parse(readFileSync(new URL('../packages/core/i18n/en.json',import.meta.url),'utf8'));
  assert.equal(dictionary['Entité'],'Entity');
});

test('collector reason translation ignores inherited dictionary properties and preserves evidence',async()=>{
  const {bilingualAudit}=await import('../packages/core/i18n.js');
  const implementation={meta:{id:'test-localization',title:'Test',description:'Test',requiredArtifacts:[]},audit:artifacts=>artifacts.SeoGeoPage};
  const Wrapped=bilingualAudit(implementation,implementation);
  for(const reason of ['constructor','toString','__proto__','Unknown reason']){
    const page={robots:{reason},rendered:{text:'Été — texte original'}};
    const result=await Wrapped.audit({SeoGeoPage:page,settings:{locale:'en-US'}},{});
    assert.equal(result.robots.reason,reason);
    assert.deepEqual(result.rendered,page.rendered);
    assert.equal(page.robots.reason,reason);
  }
});
test('translation dictionary contains only nonempty strings',()=>{
  const dictionary=JSON.parse(readFileSync(new URL('../packages/core/i18n/en.json',import.meta.url),'utf8'));
  for(const [key,value] of Object.entries(dictionary)){
    assert.ok(key.trim(), 'empty source');
    assert.equal(typeof value,'string',key);
    assert.ok(value.trim(),key);
  }
});
