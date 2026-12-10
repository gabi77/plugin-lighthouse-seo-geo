import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {geoRules as fr} from '../packages/core/rules.js';
import {geoRules as en} from '../packages/core/en/rules.js';

const inspect=(rules,data)=>{
  const html='<script type="application/ld+json">'+JSON.stringify(data)+'</script>';
  return rules.find(r=>r.id==='geo-identity-signals').run(documentModel(html,'https://example.com/article'));
};
const graph=(...nodes)=>({'@context':'https://schema.org','@graph':nodes});
for(const [lang,rules,unknown,review] of [['fr',fr,'Non vérifié','À vérifier'],['en',en,'Unverified','Review']]){
  test(lang+' identity declarations distinguish HTTP(S) sameAs and uninterpreted values',()=>{
    const result=inspect(rules,graph({'@type':'Person',name:'Author',sameAs:['https://example.org/person','/relative','urn:example:person',42,'https://user:pass@example.org/']}));
    assert.equal(result.score,null);
    const entries=result.items.filter(x=>x.element.endsWith('.sameAs'));
    assert.equal(entries.length,5);
    assert.equal(entries[0].priority,'Information');
    assert.match(entries[0].observation,/https:\/\/example\.org\/person/);
    assert.ok(entries.slice(1).every(x=>x.priority===unknown));
    assert.ok(entries.every(x=>!x.observation.includes('user:pass')));
  });
  test(lang+' shared person and organization references warrant review without scoring',()=>{
    const result=inspect(rules,graph(
      {'@type':'Person','@id':'#identity',name:'Author',sameAs:'https://example.org/shared'},
      {'@type':'Organization','@id':'https://example.com/article#identity',name:'Publisher',sameAs:'https://example.org/shared'}
    ));
    const conflicts=result.items.filter(x=>x.priority===review);
    assert.deepEqual(conflicts.map(x=>x.element).sort(),['@id','sameAs']);
    assert.equal(result.score,null);
  });
  test(lang+' repeated same-kind declarations and equal names are not identity conflicts',()=>{
    const result=inspect(rules,graph(
      {'@type':'Person','@id':'#person',name:'Example',sameAs:'https://example.org/person'},
      {'@type':'Person','@id':'#person',name:'Alias',sameAs:'https://example.org/person'},
      {'@type':'Organization',name:'Example'},
      {'@type':'WebSite',name:'Example'}
    ));
    assert.equal(result.items.filter(x=>x.priority===review).length,0);
    assert.equal(result.items.filter(x=>x.priority===unknown).length,0);
    assert.equal(result.score,null);
  });
  test(lang+' custom context does not establish a shared identity',()=>{
    const result=inspect(rules,graph(
      {'@type':'Person','@id':'#identity',sameAs:'https://example.org/shared'},
      {'@context':'https://example.net/context','@type':'Organization','@id':'#identity',sameAs:'https://example.org/shared'}
    ));
    assert.equal(result.items.filter(x=>x.priority===review).length,0);
    assert.equal(result.items.filter(x=>x.priority===unknown).length,1);
  });
  test(lang+' optional identity fields and collection limits',()=>{
    assert.equal(inspect(rules,graph({'@type':'Person',name:'Author'})).items.length,1);
    const result=inspect(rules,graph({'@type':'Person',sameAs:Array.from({length:105},(_,i)=>'https://example.org/'+i)}));
    assert.equal(result.items.filter(x=>x.element.endsWith('.sameAs')).length,100);
    assert.equal(result.items.filter(x=>x.priority===unknown).length,1);
    const many=inspect(rules,graph(...Array.from({length:55},(_,i)=>({'@type':'Person',name:'Author '+i}))));
    assert.equal(many.items.length,51);
    assert.equal(many.items[0].priority,unknown);
  });
}
