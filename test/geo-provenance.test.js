import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {geoRules as fr} from '../packages/core/rules.js';
import {geoRules as en} from '../packages/core/en/rules.js';

const inspect = (rules, data) => {
  const html = '<script type="application/ld+json">'+JSON.stringify(data)+'</script>';
  return rules.find(r=>r.id==='geo-entity-linking').run(documentModel(html,'https://example.com/article'));
};
const graph = (...nodes) => ({'@context':'https://schema.org','@graph':nodes});
const article = fields => ({'@type':'Article',...fields});
for(const [lang,rules,unknown] of [['fr',fr,'Non vérifié'],['en',en,'Unverified']]){
  test(lang+' distinguishes textual citations, declared URLs, inline objects and local references',()=>{
    const report=inspect(rules,graph(article({
      citation:['A bibliographic reference','https://source.example/report',{'@id':'#source'}],
      isBasedOn:{'@type':'CreativeWork',name:'Original work',url:'https://source.example/original'}
    }),{'@type':'CreativeWork','@id':'#source',name:'Local declaration'}));
    assert.equal(report.score,null);
    assert.equal(report.items.length,4);
    assert.ok(report.items.every(x=>x.priority==='Information'));
    for(const evidence of ['A bibliographic reference','https://source.example/report','Local declaration','Original work']){
      assert.ok(report.items.some(x=>x.observation.includes(evidence)),evidence);
    }
    assert.ok(report.items.every(x=>/citation|isBasedOn/.test(x.element)));
  });
  test(lang+' unresolved, ambiguous, unsupported context and malformed source values stay unverified',()=>{
    const report=inspect(rules,graph(
      article({citation:[{'@id':'#missing'},{'@id':'#duplicate'}],isBasedOn:123}),
      {'@type':'CreativeWork','@id':'#duplicate',name:'First'},
      {'@type':'CreativeWork','@id':'#duplicate',name:'Second'},
      article({'@context':'https://example.org/custom',citation:'Unknown semantics'}),
      article({isBasedOn:{'@context':'https://example.org/custom','@type':'CreativeWork',name:'Unknown object'}})
    ));
    assert.equal(report.items.length,5);
    assert.ok(report.items.every(x=>x.priority===unknown));
    assert.equal(report.score,null);
  });
  test(lang+' provenance is optional, bounded and ordinary relations remain available',()=>{
    assert.equal(inspect(rules,graph(article({name:'No citations'}))).notApplicable,true);
    const report=inspect(rules,graph(article({citation:Array.from({length:105},(_,i)=>'Reference '+i),author:{'@type':'Person',name:'Author'}})));
    assert.equal(report.items.filter(x=>x.element.endsWith('.citation')).length,100);
    assert.equal(report.items.filter(x=>x.priority===unknown).length,1);
    assert.ok(report.items.some(x=>x.element.endsWith('.author')));
    assert.equal(report.score,null);
  });
}
