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
  npm(['install','--ignore-scripts','--no-audit','--no-fund','--no-package-lock','lighthouse@'+manifest.devDependencies.lighthouse,'chrome-launcher@'+manifest.devDependencies['chrome-launcher'],...archives],dir);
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
if(process.env.CHROME_PATH){
  const {createServer}=await import('node:http');
  const {default:lighthouse,generateReport}=await import('lighthouse');
  const {launch}=await import('chrome-launcher');
  const server=createServer((req,res)=>{
    if(req.url==='/robots.txt'){res.writeHead(200,{'content-type':'text/plain'});res.end('User-agent: *\\nAllow: /');return;}
    res.writeHead(200,{'content-type':'text/html'});
    res.end('<!doctype html><html lang="en"><head><title>Package smoke</title><meta name="description" content="Package smoke fixture"></head><body><main><h1>Question?</h1><p>Answer from packed modules.</p></main></body></html>');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let chrome;
  try{
    chrome=await launch({chromeFlags:['--headless=new',...(process.env.CHROME_NO_SANDBOX==='1'?['--no-sandbox']:[])]});
    const names=['lighthouse-plugin-seo-advanced','lighthouse-plugin-geo-audit','lighthouse-plugin-aeo-audit'];
    for(const locale of ['fr','en-US']){
      const config={extends:'lighthouse:default',settings:{onlyCategories:names},audits:plugins.flatMap(p=>p.audits),categories:Object.fromEntries(names.map((name,i)=>[name,plugins[i].category]))};
      const result=await lighthouse('http://127.0.0.1:'+server.address().port+'/',{port:chrome.port,locale,output:'json',logLevel:'error'},config);
      assert.ok(result?.lhr);
      assert.equal(result.lhr.runtimeError,undefined);
      attachReportMetadata(result.lhr,'basic');
      for(const plugin of plugins)for(const ref of plugin.category.auditRefs){
        assert.ok(result.lhr.audits[ref.id],ref.id);
        assert.notEqual(result.lhr.audits[ref.id].scoreDisplayMode,'error',ref.id);
      }
      assert.equal(result.lhr.categories[names[2]].score,null);
      assert.equal(result.lhr.audits['aeo-question-sections'].details.items[0].answer,'Answer from packed modules.');
      assert.ok(generateReport(result.lhr,'html').includes('seoGeo'));
    }
    console.log('Packed browser navigation verified in FR and EN');
  }finally{
    try{if(chrome)await chrome.kill();}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
  }
}
`);
  execFileSync(process.execPath,[join(dir,'smoke.mjs')],{cwd:dir,stdio:'inherit',timeout:180000});
}finally{
  await rm(dir,{recursive:true,force:true});
}
