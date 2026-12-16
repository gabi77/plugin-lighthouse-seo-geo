import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {reviewedLighthouseVersion} from '../packages/core/coverage-registry.js';
import {pluginVersion,schemaVersion,attachReportMetadata} from 'lighthouse-seo-geo-core';
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const root=read('package.json'),lock=read('package-lock.json');
test('release manifests and lockfile share exact versions and reviewed Lighthouse compatibility',()=>{
  assert.equal(lock.version,root.version);
  assert.equal(lock.packages[''].version,root.version);
  assert.equal(root.devDependencies.lighthouse,reviewedLighthouseVersion);
  assert.equal(lock.packages['node_modules/lighthouse'].version,reviewedLighthouseVersion);
  for(const name of ['core','seo','geo','aeo']){
    const path='packages/'+name;
    const manifest=read(path+'/package.json'),locked=lock.packages[path];
    assert.equal(manifest.version,root.version,name);
    assert.equal(locked.version,manifest.version,name);
    assert.equal(locked.name,manifest.name,name);
    assert.deepEqual(locked.dependencies,manifest.dependencies,name);
    assert.deepEqual(locked.peerDependencies,manifest.peerDependencies,name);
    assert.deepEqual(locked.engines,manifest.engines,name);
    assert.equal(manifest.peerDependencies.lighthouse,reviewedLighthouseVersion,name);
    assert.equal(manifest.engines.node,root.engines.node,name);
    assert.equal(lock.packages['node_modules/'+manifest.name].resolved,path);
    assert.equal(lock.packages['node_modules/'+manifest.name].link,true);
    assert.ok(existsSync(new URL('../'+path+'/'+manifest.main,import.meta.url)),name);
    if(name!=='core')assert.equal(manifest.dependencies['lighthouse-seo-geo-core'],root.version,name);
  }
  assert.equal(pluginVersion,root.version);
  assert.equal(typeof attachReportMetadata,'function');
  assert.ok(existsSync(new URL('../docs/schemas/lhr-seo-geo-'+schemaVersion+'.schema.json',import.meta.url)));
});
