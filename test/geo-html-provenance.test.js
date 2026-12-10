import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {geoRules as fr} from '../packages/core/rules.js';
import {geoRules as en} from '../packages/core/en/rules.js';

const inspect=(rules,html)=>rules.find(r=>r.id==='geo-entity-linking').run(documentModel(html,'https://example.com/articles/current'));
for(const [lang,rules,unknown] of [['fr',fr,'Non vérifié'],['en',en,'Unverified']]){
  test(lang+' explicit HTML citation semantics, relative URL and document base',()=>{
    const report=inspect(rules,'<head><base href="https://example.com/library/"></head><main><blockquote cite="paper">Quotation</blockquote><q cite="https://source.example/report">Short quotation</q><cite>Published <em>work</em></cite><a href="https://unrelated.example/">Ordinary link</a></main>');
    assert.equal(report.score,null);
    assert.equal(report.items.length,3);
    for(const evidence of ['https://example.com/library/paper','https://source.example/report','Published work']){
      assert.ok(report.items.some(x=>x.observation.includes(evidence)),evidence);
    }
    assert.ok(report.items.every(x=>x.priority==='Information'));
    assert.ok(report.items.every(x=>!x.observation.includes('unrelated.example')));
  });
  test(lang+' explicit hidden markup, navigation and noncitation links excluded',()=>{
    const report=inspect(rules,'<nav><cite>Nav</cite></nav><aside><q cite="https://aside.example">Aside</q></aside><main><div hidden><cite>Hidden</cite></div><div aria-hidden="true"><q cite="/hidden">Hidden</q></div><div style="display: none"><cite>CSS hidden</cite></div><cite>Real <span hidden>secret</span> title</cite><a href="/reference">Source</a><blockquote>Unattributed quotation</blockquote></main>');
    assert.equal(report.items.length,1);
    assert.ok(report.items[0].observation.includes('Real title'));
    assert.ok(!report.items[0].observation.includes('secret'));
    assert.equal(inspect(rules,'<p>Text <a href="/reference">Source</a></p>').notApplicable,true);
  });
  test(lang+' invalid declarations and empty titles stay unverified',()=>{
    const report=inspect(rules,'<q cite="">Empty</q><blockquote cite="javascript:noop()">Non HTTP</blockquote><cite> </cite>');
    assert.equal(report.items.length,3);
    assert.ok(report.items.every(x=>x.priority===unknown));
    assert.equal(report.score,null);
  });
  test(lang+' HTML evidence is bounded and coexists with JSON-LD declarations',()=>{
    const json='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'Article',citation:'Bibliography'})+'</script>';
    const report=inspect(rules,json+'<main>'+Array.from({length:55},(_,i)=>'<cite>Work '+i+'</cite>').join('')+'</main>');
    assert.equal(report.items.length,52);
    assert.equal(report.items.filter(x=>x.priority===unknown).length,1);
    assert.ok(report.items.some(x=>x.observation.includes('Bibliography')));
    const long=inspect(rules,'<cite>'+'a'.repeat(1300)+'</cite>');
    assert.equal(long.items[0].priority,unknown);
  });
}
