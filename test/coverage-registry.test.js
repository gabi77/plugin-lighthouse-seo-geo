import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultConfig} from 'lighthouse';
import {coverageRegistry, categoryOwners, reviewedLighthouseVersion} from '../packages/core/coverage-registry.js';
import {activeRules, categoryWeight, retiredAudits, nativeScoreOwners} from '../packages/core/audit-coverage.js';
import {seoRules, geoRules} from '../packages/core/rules.js';
import {seoRules as enSeo, geoRules as enGeo} from '../packages/core/en/rules.js';
import seo from '../packages/seo/plugin.js';
import geo from '../packages/geo/plugin.js';
import aeo from '../packages/aeo/plugin.js';
import {aeoDefinitions} from '../packages/core/aeo-audits.js';
import advanced from '../config/advanced.js';
import basicConfig from '../config/basic.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const ids = Object.keys(coverageRegistry).sort();
const native = Object.fromEntries(Object.entries(defaultConfig.categories).map(([category, config]) =>
  [category, Object.fromEntries(config.auditRefs.map(({id,weight}) => [id,weight]))]));
const nativeIds = new Set(Object.values(native).flatMap(Object.keys));

test('native version and category membership/weights require explicit review on upgrade', () => {
  const snapshot = JSON.parse(read('test/fixtures/native-coverage-13.8.0.json'));
  assert.equal(snapshot.version, reviewedLighthouseVersion);
  assert.equal(JSON.parse(read('package.json')).devDependencies.lighthouse, reviewedLighthouseVersion);
  assert.equal(JSON.parse(read('node_modules/lighthouse/package.json')).version, reviewedLighthouseVersion);
  assert.deepEqual(native, snapshot.categories);
});

test('coverage registry is exhaustive, uniquely owned and consistent with both configurations', () => {
  const standalone = [...seo.category.auditRefs.map(ref => ({...ref, owner:'seo'})),
    ...geo.category.auditRefs.map(ref => ({...ref, owner:'geo'})), ...aeo.category.auditRefs.map(ref=>({...ref,owner:'aeo'}))];
  const basic = Object.entries(basicConfig.categories).flatMap(([category,config])=>config.auditRefs.map(ref=>({...ref,owner:Object.keys(categoryOwners).find(key=>categoryOwners[key]===category)})));
  assert.equal(basic.length,35);
  const advancedRefs = Object.entries(advanced.categories).flatMap(([category,config]) =>
    config.auditRefs.map(ref=>({...ref, owner:Object.keys(categoryOwners).find(key=>categoryOwners[key]===category)})));
  assert.equal(ids.length,40);
  assert.deepEqual(advancedRefs.map(a=>a.id).sort(),ids);
  assert.deepEqual(basic.map(a=>a.id).sort(),ids.filter(id=>coverageRegistry[id].mode==='basic'));
  assert.equal(new Set(Object.values(coverageRegistry).map(p=>p.concept)).size,ids.length);
  for (const ref of [...basic,...advancedRefs]) {
    const policy = coverageRegistry[ref.id];
    assert.equal(policy.owner, ref.owner,ref.id);
    assert.equal(policy.weight, ref.weight,ref.id);
    assert.ok(!nativeIds.has(ref.id),ref.id);
    assert.ok(!Object.hasOwn(retiredAudits,ref.id),ref.id);
    for(const id of policy.native) assert.ok(nativeIds.has(id),id);
    assert.ok(policy.scope.fr && policy.scope.en && policy.concept,ref.id);
  }
  for(const rules of [[...seoRules,...geoRules],[...enSeo,...enGeo]]) {
    assert.deepEqual(activeRules(rules).map(r=>r.id).sort(),standalone.filter(a=>a.owner!=='aeo').map(a=>a.id).sort());
    for (const rule of activeRules(rules)) assert.equal(categoryWeight(rule),coverageRegistry[rule.id].weight,rule.id);
    for (const id of Object.keys(retiredAudits)) assert.ok(rules.some(r=>r.id===id),id);
  }
  assert.deepEqual(aeoDefinitions.map(d=>d.id).sort(),basic.filter(a=>a.owner==='aeo').map(a=>a.id).sort());
  for(const [id,natives] of Object.entries(nativeScoreOwners)) {
    assert.equal(coverageRegistry[id].weight,0,id);
    for(const nativeId of natives) assert.ok(coverageRegistry[id].native.includes(nativeId),id);
  }
  assert.throws(()=>categoryWeight({id:'seo-unreviewed',weight:1}),/Missing coverage policy/);
});

test('both coverage matrices describe precisely the registered IDs, weights and scopes', () => {
  for(const lang of ['fr','en']){
    const doc=read(lang==='fr'?'docs/coverage-matrix.md':'docs/coverage-matrix.en.md');
    const rows=doc.split('\n').filter(line=>line.startsWith('| `'));
    assert.equal(rows.length,ids.length);
    for(const [id,p] of Object.entries(coverageRegistry)) {
      const row='| `'+id+'` | '+p.owner+' | '+p.mode+' | '+p.weight+' | `'+p.concept+'` | '+(p.native.map(n=>'`'+n+'`').join(', ')||'—')+' | '+p.scope[lang]+' |';
      assert.ok(rows.includes(row),id);
    }
  }
});

test('all published workspace peers match the reviewed Lighthouse version', () => {
  const lock=JSON.parse(read('package-lock.json'));
  for(const name of ['core','seo','geo','aeo']) {
    const path='packages/'+name;
    assert.equal(JSON.parse(read(path+'/package.json')).peerDependencies.lighthouse,reviewedLighthouseVersion,path);
    assert.equal(lock.packages[path].peerDependencies.lighthouse,reviewedLighthouseVersion,path+' lockfile');
  }
});
