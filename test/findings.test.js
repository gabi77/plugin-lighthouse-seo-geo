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
  const report = findingsReport({lighthouseVersion:'13.8.0',configSettings:{locale:'en'},audits:{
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
 const report=findingsReport({lighthouseVersion:'13.8.0',audits:{
   'aeo-faq-consistency':{id:'aeo-faq-consistency',scoreDisplayMode:'informative',score:null}
 }});
 assert.equal(report.audits.length,1);
 assert.equal(report.audits[0].coveragePolicy.owner,'aeo');
 assert.equal(report.aeoCoverage.checks,1);
 assert.equal(report.audits[0].score,null);
});

test('findings preserve versioned LHR evidence and prefer stable coverage over display text',()=>{
  const metadata={pluginVersion:'1.0.0',schemaVersion:'3.2.0',mode:'basic',retiredAudits:{}};
  const item={priorityCode:'info',actionLevel:'info',coverage:'external-only',coverageReason:'external-only'};
  const lhr={seoGeo:metadata,audits:{
    'geo-google-access-summary':{id:'geo-google-access-summary',scoreDisplayMode:'informative',score:null,actionLevel:'info',coverage:'partial',relatedNativeAudits:['is-crawlable'],details:{items:[item]}},
    'seo-title-details':{id:'seo-title-details',scoreDisplayMode:'informative',score:null,actionLevel:'info',coverage:'observed',displayValue:'partial',relatedNativeAudits:[]},
    'is-crawlable':{id:'is-crawlable',scoreDisplayMode:'binary',score:0}
  }};
  const result=findingsReport(lhr);
  assert.deepEqual(result.seoGeo,metadata);
  assert.notEqual(result.seoGeo,metadata);
  assert.equal(result.audits[0].status,'partiel');
  assert.equal(result.audits[0].actionLevel,'info');
  assert.equal(result.audits[0].coverage,'partial');
  assert.deepEqual(result.audits[0].findings,[item]);
  assert.deepEqual(result.audits[0].relatedNativeAudits,[{id:'is-crawlable',available:true,score:0,mode:'binary'}]);
  assert.equal(result.audits[1].status,'informatif');
  assert.deepEqual(result.audits[1].relatedNativeAudits,[]);
  assert.equal(result.schemaVersion,1);
});

test('legacy findings do not fabricate report metadata or machine action levels',()=>{
  const result=findingsReport({audits:{a:{id:'seo-title-details',scoreDisplayMode:'informative',details:{items:[{priorityCode:'unverified'}]}}}});
  assert.equal(result.seoGeo,undefined);
  assert.equal(result.audits[0].actionLevel,undefined);
  assert.equal(result.audits[0].status,'partiel');
});
