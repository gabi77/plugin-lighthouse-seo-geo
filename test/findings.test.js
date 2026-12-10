import test from 'node:test';
import assert from 'node:assert/strict';
import {findingsReport} from '../scripts/findings.js';
test('Coverage never presents informational or partially verified results as passes', () => {
  const report = findingsReport({audits: {
    a: {id:'seo-info', scoreDisplayMode:'informative', score:1},
    b: {id:'geo-indexability', scoreDisplayMode:'informative', score:1, details:{items:[{priority:'Non vérifié'}]}},
    c: {id:'seo-pass', scoreDisplayMode:'binary', score:1},
    d: {id:'seo-fail', scoreDisplayMode:'binary', score:0},
    e: {id:'seo-na', scoreDisplayMode:'notApplicable', score:null},
    f: {id:'geo-content-review', scoreDisplayMode:'manual', score:null},
  }});
  assert.deepEqual(report.coverage, {informatif:1,partiel:1,'conforme-au-controle':1,anomalie:1,'non-applicable':1,manuel:1});
  assert.equal(report.audits[0].score,null);
  assert.equal(report.geoCoverage.manual.manual,1);
  assert.equal(report.geoCoverage.technical.partial,1);
});

test('native agentic references never enter custom findings or coverage', () => {
  const report = findingsReport({audits: {
    'webmcp-registered-tools': {id:'webmcp-registered-tools', scoreDisplayMode:'informative', score:null},
    'llms-txt': {id:'llms-txt', scoreDisplayMode:'binary', score:0},
    'geo-llms-file': {id:'geo-llms-file', scoreDisplayMode:'informative', score:null},
  }});
  assert.equal(report.audits.length, 1);
  assert.deepEqual(report.coverage, {informatif:1});
  assert.equal(report.audits[0].relatedNativeAudits[0].id, 'llms-txt');
  assert.ok(report.nativeAgenticReferences.some(r=>r.id==='webmcp-registered-tools' && r.available));
  assert.ok(report.nativeAgenticReferences.some(r=>r.id==='webmcp-form-coverage' && !r.available));
});

test('coverage policy exposes reviewed ownership, localized scope and actual native version match', () => {
  const report = findingsReport({lighthouseVersion:'13.6.0',configSettings:{locale:'en'},audits:{
    'seo-canonical-http-consistency': {id:'seo-canonical-http-consistency', scoreDisplayMode:'binary',score:0},
    canonical:{id:'canonical',scoreDisplayMode:'binary',score:0},
    'seo-unknown':{id:'seo-unknown',scoreDisplayMode:'informative',score:null}
  }});
  assert.equal(report.nativeVersionMatchesReview,true);
  assert.equal(report.audits[0].coveragePolicy.owner,'seo');
  assert.equal(report.audits[0].coveragePolicy.categoryWeight,0);
  assert.match(report.audits[0].coveragePolicy.scope,/HTTP evidence/);
  assert.equal(report.audits[0].relatedNativeAudits[0].id,'canonical');
  assert.equal(report.audits[1].coveragePolicy.status,'unregistered');
  assert.equal(findingsReport({lighthouseVersion:'14.0.0',audits:{}}).nativeVersionMatchesReview,false);
});

test('AEO findings are separately attributed without native score duplication',()=>{
 const report=findingsReport({lighthouseVersion:'13.6.0',audits:{
   'aeo-faq-consistency':{id:'aeo-faq-consistency',scoreDisplayMode:'informative',score:null}
 }});
 assert.equal(report.audits.length,1);
 assert.equal(report.audits[0].coveragePolicy.owner,'aeo');
 assert.equal(report.aeoCoverage.checks,1);
 assert.equal(report.audits[0].score,null);
});
