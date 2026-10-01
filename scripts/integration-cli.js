import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const exec = promisify(execFile);
const fixture = await readFile(new URL('../test/fixtures/good.html', import.meta.url));
const directory = await mkdtemp(join(tmpdir(), 'seo-geo-cli-'));
const server = createServer((req,res)=>{
  if (req.url === '/page') {res.writeHead(200,{'content-type':'text/html'});res.end(fixture);}
  else {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
  for (const [mode,language,count] of [['advanced','en',35],['basic','fr',28]]) {
    const args = [fileURLToPath(new URL('../bin/lighthouse-seo-geo.js',import.meta.url)), '--mode', mode,
      `http://127.0.0.1:${server.address().port}/page`, '--lang',language,'--output',join(directory,mode)];
    if(process.env.CHROME_NO_SANDBOX === '1') args.push('--no-sandbox');
    await exec(process.execPath,args,{cwd:directory,timeout:180000});
    const report=JSON.parse(await readFile(join(directory,mode,'audit.findings.json'),'utf8'));
    assert.equal(report.audits.length,count);assert.equal(report.language,language);
    assert.ok((await readFile(join(directory,mode,'audit.report.html'),'utf8')).includes('<html'));
    console.log(`CLI OK: ${mode}, ${language}, ${count} audits, external working directory`);
  }
} finally {
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
  await rm(directory,{recursive:true,force:true});
}
