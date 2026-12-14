import test from 'node:test';
import assert from 'node:assert/strict';
import {enrichReportActions} from '../scripts/report-actions.js';

test('stable codes drive row actions and coverage independently of language and score', () => {
  const native = {id:'canonical',score:1};
  const custom = {id:'seo-canonical-details',score:null,scoreDisplayMode:'informative',details:{items:[
    {priorityCode:'review',priority:'À vérifier'}, {priorityCode:'unverified',priority:'Unverified'}, {priorityCode:'pass'}
  ]}};
  const lhr = {audits:{canonical:native, custom}};
  assert.equal(enrichReportActions(lhr),lhr);
  assert.deepEqual(custom.details.items.map(r=>r.actionLevel),['review','unverifiable','pass']);
  assert.equal(custom.coverage,'partial');
  assert.equal(custom.actionLevel,'review');
  assert.deepEqual(custom.relatedNativeAudits,['canonical']);
  assert.deepEqual(native,{id:'canonical',score:1});
  assert.equal(custom.score,null);
});

test('execution failure, manual and not applicable remain distinct', () => {
  const audits = {
    error:{id:'seo-title-details',scoreDisplayMode:'error'},
    manual:{id:'geo-content-review',scoreDisplayMode:'manual'},
    na:{id:'aeo-faq-consistency',scoreDisplayMode:'notApplicable'},
    failed:{id:'seo-jsonld-syntax',scoreDisplayMode:'binary',score:0}
  };
  enrichReportActions({audits});
  assert.equal(audits.error.coverage,'unavailable');
  assert.equal(audits.error.actionLevel,'unverifiable');
  assert.equal(audits.manual.actionLevel,'review');
  assert.equal(audits.na.coverage,'notApplicable');
  assert.equal(audits.na.actionLevel,'info');
  assert.equal(audits.failed.actionLevel,'fix');
});
