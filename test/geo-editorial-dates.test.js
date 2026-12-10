import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {geoRules as fr} from '../packages/core/rules.js';
import {geoRules as en} from '../packages/core/en/rules.js';

const audit = (rules, published, modified) => {
  const data = {'@context':'https://schema.org','@type':'Article',datePublished:published,dateModified:modified};
  const html = '<script type="application/ld+json">'+JSON.stringify(data)+'</script>';
  return rules.find(r=>r.id==='geo-date-signals').run(documentModel(html,'https://example.com/'));
};
for (const [lang,rules,review,info] of [['fr',fr,'À vérifier','Information'],['en',en,'Review','Information']]) {
  test(lang+' editorial date diagnostics reject invalid calendar dates and ambiguous strings',()=>{
    for(const date of ['2025-02-29','2026-04-31','2026-13-01','December 1, 2026','12/01/2026','2026-01-01T25:00Z','2026-01-01T09:00+02:99',1234]) {
      const result=audit(rules,date,'2026-12-10');
      assert.equal(result.items[0].priority,review,String(date));
      assert.equal(result.items.length,2,String(date));
      assert.equal(result.score,null);
    }
  });
  test(lang+' valid leap day and same-precision date ordering',()=>{
    assert.equal(audit(rules,'2024-02-29','2024-03-01').items[2].priority,info);
    assert.equal(audit(rules,'2024-03-01','2024-02-29').items[2].priority,review);
  });
  test(lang+' explicit offsets are compared as instants, not wall-clock times',()=>{
    assert.equal(audit(rules,'2026-12-10T10:00+01:00','2026-12-10T09:30Z').items[2].priority,info);
    assert.equal(audit(rules,'2026-12-10T10:00+01:00','2026-12-10T09:30+01:00').items[2].priority,review);
  });
  test(lang+' mixed or unspecified timezone precision is not used to infer ordering',()=>{
    for(const pair of [['2026-12-10','2026-12-10T01:00Z'],['2026-12-10T10:00','2026-12-10T09:00Z'],['2026-12-10T10:00','2026-12-10T09:00']]){
      const result=audit(rules,...pair);
      assert.equal(result.items.length,2);
      assert.ok(result.items.every(x=>x.priority===info));
    }
  });
}
