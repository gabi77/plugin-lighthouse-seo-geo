import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const exec = promisify(execFile);
const fixture = (await readFile(new URL('../test/fixtures/good.html', import.meta.url),'utf8')).replace('</head>', '<link rel="alternate" type="application/rss+xml" href="/feed.xml"></head>');
let feedRequests=0;
const directory = await mkdtemp(join(tmpdir(), 'seo-geo-cli-'));
const server = createServer((req,res)=>{
  if (['/page','/good','/contact'].includes(req.url)) {res.writeHead(200,{'content-type':'text/html'});res.end(fixture);}
  else if(req.url==='/feed.xml'){feedRequests++;res.writeHead(200,{'content-type':'application/rss+xml'});res.end('<rss version="2.0"><channel><title>News</title><link>https://example.com/</link><description>News</description><item><guid>article-1</guid><pubDate>Wed, 01 Jan 2025 12:00:00 GMT</pubDate></item></channel></rss>');}
  else {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
  for (const [mode,language,count,crawl] of [['advanced','en',40,true],['basic','fr',35,false]]) {
    const args = [fileURLToPath(new URL('../bin/lighthouse-seo-geo.js',import.meta.url)), '--mode', mode,
      `http://127.0.0.1:${server.address().port}/page`, '--lang',language,'--output',join(directory,mode)];
    if (crawl) args.push('--crawl-pages','3','--crawl-depth','1');
    if(process.env.CHROME_NO_SANDBOX === '1') args.push('--no-sandbox');
    const beforeFeedRequests=feedRequests;
    await exec(process.execPath,args,{cwd:directory,timeout:180000});
    const report=JSON.parse(await readFile(join(directory,mode,'audit.findings.json'),'utf8'));
    assert.equal(report.audits.length,count);assert.equal(report.language,language);
    assert.equal(report.webMcpObservation.schemaVersion,1);
    assert.equal(report.feedDiscovery.schemaVersion,1);
    assert.equal(report.feedDiscovery.networkChecked,false);
    assert.equal(report.feedDiscovery.status,'discovered');
    if(mode==='advanced'){
      assert.equal(report.advancedEvidence.schemaVersion,1);
      assert.ok(['compared','partial'].includes(report.advancedEvidence.status));
      assert.equal(report.advancedEvidence.agentProfiles,undefined);
      assert.equal(report.feedInspection.status,'completed');
      assert.equal(report.feedInspection.results[0].inspection.entries,1);
      assert.equal(feedRequests-beforeFeedRequests,1);
    }else{
      assert.equal(report.feedInspection,undefined);
      assert.equal(report.advancedEvidence,undefined);
      assert.equal(feedRequests-beforeFeedRequests,0);
    }
    assert.ok(['discovered','not-declared','partial','unverified'].includes(report.feedDiscovery.status));
    assert.equal(report.webMcpObservation.toolExecutionPerformed,false);
    assert.ok(['compared','not-applicable','partial','unverified'].includes(report.webMcpObservation.status));
    const reportHtml=await readFile(join(directory,mode,'audit.report.html'),'utf8');
    assert.ok(reportHtml.includes('<html'));
    assert.ok(reportHtml.includes('id="webmcp-observation-panel"'));
    assert.ok(reportHtml.includes('id="feed-observation-panel"'));
    assert.equal(reportHtml.includes('id="advanced-evidence-panel"'),mode==='advanced');
    assert.ok(reportHtml.includes(language==='fr'?'WebMCP — observation complémentaire':'WebMCP — complementary observation'));
    assert.equal(report.webMcpObservation.exposureContext.securityAnnotations,'not-collected');
    if (crawl) {
      const site=JSON.parse(await readFile(join(directory,mode,'audit.site.json'),'utf8'));
      const summary = await readFile(join(directory, mode, 'audit.site.html'), 'utf8');
      assert.ok(summary.includes('Cross-page diagnostics'));
      assert.ok(report.siteCoverage);
      assert.equal(site.summary.pagesFetched,3); assert.equal(site.summary.brokenInternalLinks,0);
    }
    console.log(`CLI OK: ${mode}, ${language}, ${count} audits${crawl ? ', bounded site crawl' : ''}, external working directory`);
  }
} finally {
  server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
  await rm(directory,{recursive:true,force:true});
}
