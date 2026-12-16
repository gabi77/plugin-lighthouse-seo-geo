import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {parseArgs, runCli} from '../scripts/cli.js';
const url = 'https://example.com/';
test('CLI accepts URL and options in either order and preserves old basic alias', () => {
  const parsed = parseArgs(['--lang','en',url,'--mode','basic','--output','out dir']);
  assert.equal(parsed.url,url); assert.equal(parsed.options.basicMode,true);
  assert.equal(parsed.options.output,'out dir'); assert.equal(parsed.options.language,'en');
  assert.equal(parseArgs([url,'--basic']).options.basicMode,true);
  assert.equal(parseArgs([url]).options.basicMode,false);
  assert.equal(parseArgs([url,'--crawl']).options.crawlPages,20);
  assert.equal(parseArgs([url,'--crawl']).options.crawlDepth,1);
  const crawl=parseArgs([url,'--crawl-pages','12','--crawl-depth','2']);
  assert.equal(crawl.options.crawlPages,12); assert.equal(crawl.options.crawlDepth,2);
});
test('CLI rejects conflicting modes, unknown options and invalid inputs before launching Chrome', async () => {
  for (const args of [[],[url,'--lang','de'],[url,'--mode','other'],[url,'--basic','--mode','advanced'],[url,'--output'],[url,'--unknown'],[url,url],['file:///etc/passwd'],['https://user:pass@example.com'],[url,'--crawl-pages','0'],[url,'--crawl-pages','21'],[url,'--crawl-depth','2'],[url,'--crawl','--crawl-depth','4']]) {
    let invoked=false;
    const code=await runCli(args,{runAudit:async()=>{invoked=true},stdout:()=>{},stderr:()=>{}});
    assert.equal(code,1,JSON.stringify(args)); assert.equal(invoked,false);
  }
});
test('CLI distinguishes findings from execution errors and launch failures', async()=>{
  for(const [audit,expected] of [[{score:0,scoreDisplayMode:'binary'},0],[{id:'seo-test',scoreDisplayMode:'error'},2]]) {
    assert.equal(await runCli([url],{runAudit:async()=>({lhr:{audits:{test:audit}}}),stdout:()=>{},stderr:()=>{}}),expected);
  }
  assert.equal(await runCli([url],{runAudit:async()=>{throw Error('launch failure')},stdout:()=>{},stderr:()=>{}}),1);
});
test('executable help and version work from another directory without launching Chrome',()=>{
  const bin=new URL('../bin/lighthouse-seo-geo.js',import.meta.url);
  for(const [args,pattern] of [[['--help'],/Langue du rapport/],[['--help','--lang','en'],/Report language/]]) {
    const result=spawnSync(process.execPath,[fileURLToPath(bin),...args],{cwd:tmpdir(),encoding:'utf8',env:{...process.env,CHROME_PATH:'/nonexistent'}});
    assert.equal(result.status,0,result.stderr); assert.match(result.stdout,pattern);
  }
  const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
  for(const flag of ['--version','-V']){
    const result=spawnSync(process.execPath,[fileURLToPath(bin),flag],{cwd:tmpdir(),encoding:'utf8',env:{...process.env,CHROME_PATH:'/nonexistent'}});
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.stdout.trim(),version);
  }
});

test('CLI preserves profile, baseline, output and optional Advanced probes independently',()=>{
 const p=parseArgs([url,'--profile','profile.json','--baseline','old.json','--output','out','--agent-probes']);
 assert.equal(p.options.profile,'profile.json');assert.equal(p.options.baseline,'old.json');assert.equal(p.options.output,'out');assert.equal(p.options.agentProbes,true);
 assert.throws(()=>parseArgs([url,'--basic','--agent-probes']),/Advanced/);
});
