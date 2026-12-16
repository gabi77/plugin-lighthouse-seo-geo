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

test('explicit evidence references distinguish missing, truncated and available source evidence',()=>{
  const row={priorityCode:'info',relatedAuditId:'geo-snippet-controls',directive:'data-nosnippet',elementCount:2};
  const source={id:'geo-snippet-controls',score:null,scoreDisplayMode:'informative',details:{items:[]}};
  const consumer={id:'geo-bing-grounding-controls',score:null,scoreDisplayMode:'informative',details:{items:[row]}};
  const lhr={audits:{[consumer.id]:consumer}};
  enrichReportActions(lhr);
  assert.deepEqual(row.evidenceReference,{auditId:source.id,available:false,evidenceAvailable:false});
  lhr.audits[source.id]=source;
  enrichReportActions(lhr);
  assert.deepEqual(row.evidenceReference,{auditId:source.id,available:true,evidenceAvailable:false});
  source.details.items.push({directive:'data-nosnippet',priorityCode:'info',selector:'div',textExcerpt:'Example'});
  enrichReportActions(lhr);
  assert.deepEqual(row.evidenceReference,{auditId:source.id,available:true,evidenceAvailable:true});
  assert.equal(row.elementCount,2);
  assert.equal(consumer.details.items.length,1);
  assert.equal(source.details.items.length,1);
  const snapshot=structuredClone(lhr);
  enrichReportActions(lhr);
  assert.deepEqual(lhr,snapshot);
});

test('Bing reference rows display count and localized source guidance without copying excerpts',()=>{
  for(const locale of ['fr','en-US']){
    const row={priorityCode:'info',relatedAuditId:'geo-snippet-controls',directive:'data-nosnippet',elementCount:2};
    const source={id:'geo-snippet-controls',score:null,scoreDisplayMode:'informative',details:{items:[{directive:'data-nosnippet',textExcerpt:'Private example',priorityCode:'info'}]}};
    const consumer={id:'geo-bing-grounding-controls',score:null,scoreDisplayMode:'informative',details:{items:[row]}};
    const lhr={configSettings:{locale},audits:{[consumer.id]:consumer,[source.id]:source}};
    enrichReportActions(lhr);
    assert.equal(row.observation,locale==='fr'?'data-nosnippet — éléments détectés : 2':'data-nosnippet — elements detected: 2');
    assert.match(row.correction,/geo-snippet-controls/);
    assert.ok(!JSON.stringify(row).includes('Private example'));
    assert.equal(source.details.items[0].textExcerpt,'Private example');
    delete lhr.audits[source.id];
    enrichReportActions(lhr);
    assert.match(row.correction,locale==='fr'?/non disponibles/:/unavailable/);
    assert.equal(row.evidenceReference.available,false);
    assert.equal(row.actionLevel,'info');
  }
});
