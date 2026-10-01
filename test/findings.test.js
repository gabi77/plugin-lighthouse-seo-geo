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
