import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=await mkdtemp(join(tmpdir(),'seo-geo-pack-'));
const npm=(args,cwd)=>execFileSync(process.platform==='win32'?'npm.cmd':'npm',args,{cwd,encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});
try{
  const manifest=JSON.parse(await readFile(join(root,'package.json'),'utf8'));
  const archives=[];
  for(const name of ['core','seo','geo','aeo']){
    const packed=JSON.parse(npm(['pack','--json','--ignore-scripts','--pack-destination',dir],join(root,'packages',name)));
    archives.push(join(dir,packed[0].filename));
  }
  await writeFile(join(dir,'package.json'),JSON.stringify({name:'isolated-consumer',version:'0.0.0',private:true,type:'module'}));
  npm(['install','--ignore-scripts','--no-audit','--no-fund','--no-package-lock','lighthouse@'+manifest.devDependencies.lighthouse,...archives],dir);
  await writeFile(join(dir,'smoke.mjs'),`
import assert from 'node:assert/strict';
import {realpathSync} from 'node:fs';
import {resolve} from 'node:path';
import {attachReportMetadata,pluginVersion,schemaVersion} from 'lighthouse-seo-geo-core';
import seo from 'lighthouse-plugin-seo-advanced';
import geo from 'lighthouse-plugin-geo-audit';
import aeo from 'lighthouse-plugin-aeo-audit';
assert.equal(pluginVersion,${JSON.stringify(manifest.version)});
assert.ok(schemaVersion);
assert.equal(typeof attachReportMetadata,'function');
const plugins=[seo,geo,aeo];
for(const [i,name] of ['lighthouse-plugin-seo-advanced','lighthouse-plugin-geo-audit','lighthouse-plugin-aeo-audit'].entries()){
  const entry=realpathSync(new URL(import.meta.resolve(name)));
  assert.ok(entry.startsWith(resolve('node_modules')+'/'),entry);
  const plugin=plugins[i];
  assert.ok(plugin.audits.length);
  assert.equal(plugin.audits.length,plugin.category.auditRefs.length);
  for(const {path} of plugin.audits){
    const audit=(await import(path)).default;
    assert.ok(plugin.category.auditRefs.some(ref=>ref.id===audit.meta.id),path);
  }
}
assert.deepEqual(plugins.map(p=>p.audits.length),[18,10,3]);
const lhr={audits:{},categories:{}};
assert.equal(attachReportMetadata(lhr,'basic'),lhr);
assert.equal(lhr.seoGeo.pluginVersion,pluginVersion);
assert.equal(lhr.seoGeo.mode,'basic');
assert.equal(lhr.seoGeo.schemaVersion,schemaVersion);
console.log('Packed package imports and metadata API verified');
`);
  execFileSync(process.execPath,[join(dir,'smoke.mjs')],{cwd:dir,stdio:'inherit',timeout:60000});
}finally{
  await rm(dir,{recursive:true,force:true});
}
