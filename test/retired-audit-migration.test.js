import test from 'node:test';
import assert from 'node:assert/strict';
import {retiredAuditMigration} from '../scripts/retired-audit-migration.js';
import {retiredAudits} from '../packages/core/audit-coverage.js';

test('retired audit aliases do not register duplicate audits or invent replacement results',()=>{
  const lhr={audits:{'is-crawlable':{score:0},'seo-indexability-details':{score:null}}};
  const original=JSON.stringify(lhr);
  const migration=retiredAuditMigration(lhr);
  assert.deepEqual(Object.keys(migration).sort(),Object.keys(retiredAudits).sort());
  for(const entry of Object.values(migration)){
    assert.equal(entry.score,null);
    assert.equal(entry.scoreDisplayMode,'notApplicable');
    assert.equal(entry.status,'deprecated');
  }
  assert.deepEqual(migration['geo-indexability'].replacementAuditIds,['seo-indexability-details','is-crawlable','http-status-code']);
  assert.deepEqual(migration['geo-indexability'].availableReplacementAuditIds,['seo-indexability-details','is-crawlable']);
  assert.equal(JSON.stringify(lhr),original);
});
