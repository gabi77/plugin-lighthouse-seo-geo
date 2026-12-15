import {coverageRegistry} from '../packages/core/coverage-registry.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultConfig} from 'lighthouse';
import {retiredAudits, nativeScoreOwners, nativeAgenticAudits, complementaryAudits, activeRules, categoryWeight} from '../packages/core/audit-coverage.js';
import {seoRules, geoRules} from '../packages/core/rules.js';
import seo from '../packages/seo/plugin.js';
import geo from '../packages/geo/plugin.js';
import basic from '../config/basic.js';
import advanced from '../config/advanced.js';

const nativeIds = new Set(Object.values(defaultConfig.categories).flatMap(category => category.auditRefs.map(a => a.id)));
const plugins = [...seo.category.auditRefs, ...geo.category.auditRefs];
const rules = [...seoRules, ...geoRules];

test('reviewed native audit ownership stays valid for installed Lighthouse', () => {
  for (const {native} of Object.values(retiredAudits)) for (const id of native) assert.ok(nativeIds.has(id), id);
  for (const ids of Object.values(nativeScoreOwners)) for (const id of ids) assert.ok(nativeIds.has(id), id);
  const agentic = defaultConfig.categories['agentic-browsing'];
  assert.ok(agentic);
  for (const id of nativeAgenticAudits) assert.ok(agentic.auditRefs.some(a => a.id === id), id);
  for (const config of [basic, advanced]) for (const id of ['seo', 'accessibility', 'agentic-browsing']) assert.ok(config.settings.onlyCategories.includes(id), id);
});

test('generated plugin reports omit retired rules and do not duplicate native IDs or weights', () => {
  assert.deepEqual(plugins.map(a => a.id), activeRules(rules).map(r => r.id));
  for (const id of Object.keys(retiredAudits)) {
    assert.ok(rules.some(r => r.id === id), id);
    assert.ok(!plugins.some(a => a.id === id), id);
  }
  for (const rule of activeRules(rules)) {
    assert.ok(!nativeIds.has(rule.id), rule.id);
    assert.equal(plugins.find(a => a.id === rule.id).weight, categoryWeight(rule));
  }
  assert.equal(new Set(plugins.map(a => a.id)).size, plugins.length);
  for (const id of Object.keys(nativeScoreOwners)) assert.equal(plugins.find(a => a.id === id).weight, 0);
});

test('reviewed complementary audit boundaries have native references and no custom weight', () => {
  const refs = Object.values(advanced.categories).flatMap(category=>category.auditRefs);
  for (const [id, policy] of Object.entries(complementaryAudits)) {
    assert.ok(policy.uniqueCoverage, id);
    for (const native of policy.native) assert.ok(nativeIds.has(native), native);
    assert.ok(refs.some(a=>a.id===id), id);
    assert.ok(refs.filter(a=>a.id===id).every(a=>a.weight===0), id);
  }
  assert.equal(seoRules.find(r=>r.id==='seo-indexability-details').weight, 0);
});

test('native-related diagnostics remain unweighted except explicitly distinct multiplicity checks',()=>{
  const exceptions=new Set(['seo-title-details','seo-description-details']);
  for(const [id,policy] of Object.entries(coverageRegistry)){
    if(!policy.native.length) continue;
    if(exceptions.has(id)){
      assert.ok(policy.weight>0,id);
      assert.match(policy.concept,/multiplicity$/,id);
    }else assert.equal(policy.weight,0,id);
  }
  for(const config of [basic,advanced]){
    for(const category of Object.values(config.categories)){
      for(const ref of category.auditRefs){
        const policy=coverageRegistry[ref.id];
        if(policy?.native.length&&!exceptions.has(ref.id)) assert.equal(ref.weight,0,ref.id);
      }
    }
  }
});
