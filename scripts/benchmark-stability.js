// Run separate Node processes; sample descendant resources on Linux.
// Usage: node scripts/benchmark-stability.js [--reference /path/to/checkout] [--public-smoke] [--repetitions 1..5]
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {startProcessTreeSampler} from './process-tree-sampler.js';
import {lighthouseTiming} from './lighthouse-timing.js';
const exec=promisify(execFile);
const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
if(args[0]==='--worker'){
  const [checkout,url,mode,output]=args.slice(1);
  const {auditUrl}=await import(pathToFileURL(join(checkout,'scripts/audit.js')).href);
  const sampler=startProcessTreeSampler(process.pid);
  const cpuStart=process.cpuUsage();
  const start=performance.now();
  let result;
  try { result=await auditUrl(url,{output,basicMode:mode==='basic',language:'en',measurePhases:true,chromeFlags:process.env.CHROME_NO_SANDBOX==='1'?['--no-sandbox']:[]}); } finally { sampler.stop(); }
  const elapsedMs=Math.round(performance.now()-start);
  const cpu=process.cpuUsage(cpuStart);
  const nodeCpuMs=(cpu.user+cpu.system)/1000;
  const findings=JSON.parse(await readFile(join(output,'audit.findings.json'),'utf8'));
  const errors=Object.values(result.lhr.audits).filter(a=>a.scoreDisplayMode==='error').map(a=>a.id);
  console.log('BENCH_RESULT '+JSON.stringify({elapsedMs,phaseTiming:result.phaseTiming??null,lighthouseTiming:lighthouseTiming(result.lhr),processTree:sampler.snapshot(),nodeCpuMs,nodeUserCpuMs:cpu.user/1000,nodeSystemCpuMs:cpu.system/1000,nodeMaxRssKiB:process.resourceUsage().maxRSS,customAudits:findings.audits.length,lighthouseVersion:result.lhr.lighthouseVersion,errors,runtimeError:result.lhr.runtimeError?.code||null,advancedEvidence:findings.advancedEvidence?.status||null,productEvidence:findings.advancedEvidence?.productEvidence?.rows?.map(({field,kind})=>({field,kind}))||[],timelineFields:result.lhr.audits['geo-field-timeline']?.details?.items?.filter(x=>x.kind==='dom').map(x=>x.field)||[]}));
}else{
  const referenceIndex=args.indexOf('--reference'),reference=referenceIndex>=0?resolve(args[referenceIndex+1]):null;
  const smoke=args.includes('--public-smoke');
  const load=args.includes('--load');
  const repetitionIndex=args.indexOf('--repetitions');
  const repetitions=repetitionIndex<0?1:Number(args[repetitionIndex+1]);
  if(!Number.isInteger(repetitions)||repetitions<1||repetitions>5)throw new Error('Expected --repetitions 1..5');
  const median=values=>{
    const sorted=[...values].sort((a,b)=>a-b);
    const mid=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  };
  const workspace=await mkdtemp(join(tmpdir(),'seo-geo-bench-'));
  const fixture=await readFile(join(root,'test/fixtures/good.html'),'utf8');
  const structured=(data,body)=>'<!doctype html><html lang="en"><head><title>Benchmark</title><meta name="description" content="Benchmark fixture"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...data})+'</script></head><body><main>'+body+'</main></body></html>';
  const routes=new Map([
    ['/generic',fixture],
    ['/product',structured({'@type':'Product','@id':'#product',name:'Demo product',sku:'P-1',aggregateRating:{'@type':'AggregateRating',ratingValue:4.5,reviewCount:20},offers:{'@type':'Offer','@id':'#offer',price:40,priceCurrency:'EUR',availability:'https://schema.org/InStock'}},'<section itemscope itemtype="https://schema.org/Product" itemid="#product"><h1>Demo product</h1><p itemprop="sku">P-1</p><div itemprop="aggregateRating" itemscope itemtype="https://schema.org/AggregateRating"><p itemprop="ratingValue">4.5</p><p itemprop="reviewCount">21</p></div><p itemprop="price">40</p><p itemprop="priceCurrency">EUR</p><p itemprop="availability">InStock</p></section>')],
    ['/article',structured({'@type':'Article','@id':'#article',headline:'Demo article',datePublished:'2025-01-01',dateModified:'2025-01-02'},'<h1>Demo article</h1><p>Article body for the benchmark.</p><time itemprop="datePublished" datetime="2025-01-01">2025-01-01</time><time itemprop="dateModified" datetime="2025-01-02">2025-01-02</time>')]
  ]);
  const server=createServer((req,res)=>{
    if(routes.has(req.url)){res.writeHead(200,{'content-type':'text/html'});res.end(routes.get(req.url));}
    else if(req.url==='/robots.txt'){res.writeHead(200,{'content-type':'text/plain'});res.end('User-agent: *\nDisallow:\n');}
    else{res.writeHead(404);res.end();}
  });
  const result={schemaVersion:1,node:process.version,platform:process.platform,metricScope:'wall-clock auditUrl, Node user/system CPU during auditUrl and process lifetime maximum RSS; Node CPU/RSS excludes child processes; Linux sampled descendant CPU ticks and aggregate RSS are lower-bound observations, not exact peaks or proportional memory; one cold process per sample',repetitions,rows:[],summaries:[],loadBatches:[],publicSmoke:[]};
  const run=async(checkout,url,mode,label)=>{
    try{
      const {stdout}=await exec(process.execPath,[fileURLToPath(import.meta.url),'--worker',checkout,url,mode,join(workspace,label)],{timeout:180000,maxBuffer:2*1024*1024});
      const line=stdout.split('\n').findLast(l=>l.startsWith('BENCH_RESULT '));
      if(!line)throw Error('Missing benchmark result');
      return {status:'completed',...JSON.parse(line.slice(13))};
    }catch(error){return {status:'unverified',reason:error.killed?'timeout':'execution-error'};}
  };
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const origin='http://127.0.0.1:'+server.address().port;
    for(let repetition=1;repetition<=repetitions;repetition++)for(const route of routes.keys())for(const mode of ['basic','advanced']){
      // Alternate execution order to reduce systematic first-run bias.
      const candidateRun=()=>run(root,origin+route,mode,'candidate-'+route.slice(1)+'-'+mode);
      const baselineRun=()=>reference?run(reference,origin+route,mode,'reference-'+route.slice(1)+'-'+mode):null;
      const baselineFirst=!!reference && (result.rows.length+repetition-1)%2===1;
      let candidate,baseline;
      if(baselineFirst){baseline=await baselineRun();candidate=await candidateRun();}
      else{candidate=await candidateRun();baseline=await baselineRun();}
      result.rows.push({fixture:route.slice(1),mode,repetition,candidate,baseline,baselineFirst,
        elapsedDeltaMs:candidate.status==='completed'&&baseline?.status==='completed'?candidate.elapsedMs-baseline.elapsedMs:null,
        nodeCpuDeltaMs:candidate.status==='completed'&&baseline?.status==='completed'?candidate.nodeCpuMs-baseline.nodeCpuMs:null,
        nodeRssDeltaKiB:candidate.status==='completed'&&baseline?.status==='completed'?candidate.nodeMaxRssKiB-baseline.nodeMaxRssKiB:null});
      console.log(JSON.stringify(result.rows.at(-1)));
    }
    for(const route of routes.keys())for(const mode of ['basic','advanced']){
      const rows=result.rows.filter(row=>row.fixture===route.slice(1)&&row.mode===mode);
      const summarize=side=>{
        const values=rows.map(row=>row[side]).filter(x=>x?.status==='completed'&&!x.errors.length&&!x.runtimeError);
        if(!values.length)return null;
        const elapsed=values.map(x=>x.elapsedMs),rss=values.map(x=>x.nodeMaxRssKiB);
        const trees=values.map(x=>x.processTree).filter(x=>x?.status==='sampled');
        return {completed:values.length,expected:repetitions,processTreeSamples:trees.length,medianDescendantCpuTicks:trees.length===values.length?median(trees.map(t=>t.descendantCpuTicks)):null,medianSampledTreeRssKiB:trees.length===values.length?median(trees.map(t=>t.peakTreeRssKiB)):null,medianMs:median(elapsed),minMs:Math.min(...elapsed),maxMs:Math.max(...elapsed),medianNodeCpuMs:median(values.map(x=>x.nodeCpuMs)),maxNodeCpuMs:Math.max(...values.map(x=>x.nodeCpuMs)),medianNodeRssKiB:median(rss),maxNodeRssKiB:Math.max(...rss)};
      };
      const candidate=summarize('candidate'),baseline=summarize('baseline');
      result.summaries.push({fixture:route.slice(1),mode,candidate,baseline,medianNodeCpuDeltaMs:candidate?.completed===repetitions&&baseline?.completed===repetitions?candidate.medianNodeCpuMs-baseline.medianNodeCpuMs:null,medianDeltaMs:candidate?.completed===repetitions&&baseline?.completed===repetitions?candidate.medianMs-baseline.medianMs:null});
    }
    // Local fixtures only. Do not mix reference and candidate in a batch.
    // The parent sampler observes overlapping workers and browser descendants.
    if(load){
      for(const mode of ['basic','advanced'])for(const concurrency of [1,2]){
        for(const [side,checkout] of [['baseline',reference],['candidate',root]]){
          if(!checkout)continue;
          const sampler=startProcessTreeSampler(process.pid);
          const start=performance.now(),samples=[];
          try{
            for(let offset=0;offset<2;offset+=concurrency){
              const batch=await Promise.all(Array.from({length:concurrency},(_,i)=>run(checkout,origin+'/product',mode,'load-'+side+'-'+mode+'-'+concurrency+'-'+(offset+i))));
              samples.push(...batch);
            }
          }finally{sampler.stop();}
          const valid=samples.every(x=>x.status==='completed'&&!x.errors.length&&!x.runtimeError&&x.customAudits===(mode==='basic'?35:40));
          result.loadBatches.push({side,mode,concurrency,audits:2,valid,elapsedMs:Math.round(performance.now()-start),
            nodeCpuMs:valid?samples.reduce((sum,x)=>sum+x.nodeCpuMs,0):null,
            sampledTree:sampler.snapshot(),samples});
          console.log(JSON.stringify({loadBatch:result.loadBatches.at(-1)}));
        }
      }
    }
    // Real-site smoke is sequential, opt-in and does not enable crawling or agent probes.
    if(smoke)for(const url of ['https://schema.org/Product','https://www.gabi77.com/','https://www.cap-adrenaline.com/']){
      const observed=await run(root,url,'basic','public-'+result.publicSmoke.length);
      result.publicSmoke.push({url,mode:'basic',...observed});
      console.log(JSON.stringify(result.publicSmoke.at(-1)));
    }
    await mkdir(join(root,'reports'),{recursive:true});
    await writeFile(join(root,'reports/stability-benchmark.json'),JSON.stringify(result,null,2)+'\n');
    for(const batch of result.loadBatches)assert.ok(batch.valid,JSON.stringify(batch));
    // Real-world access variability is evidence, not a deterministic CI assertion.
    for(const row of result.rows){
      assert.equal(row.candidate.status,'completed',JSON.stringify(row));
      if(reference){
        assert.equal(row.baseline.status,'completed',JSON.stringify(row));
        assert.deepEqual(row.baseline.errors,[],JSON.stringify(row));
        assert.equal(row.baseline.runtimeError,null,JSON.stringify(row));
        assert.equal(row.candidate.customAudits,row.baseline.customAudits);
        assert.equal(row.candidate.lighthouseVersion,row.baseline.lighthouseVersion);
      }
      assert.deepEqual(row.candidate.errors,[],JSON.stringify(row));
      assert.equal(row.candidate.runtimeError,null,JSON.stringify(row));
      assert.equal(row.candidate.customAudits,row.mode==='basic'?35:40);
      if(row.fixture==='product'&&row.mode==='advanced'){
        assert.ok(row.candidate.productEvidence.some(x=>x.field==='reviewCount'&&x.kind==='value-difference'),JSON.stringify(row));
        assert.ok(row.candidate.timelineFields.includes('reviewCount'),JSON.stringify(row));
      }
      if(row.fixture==='article'&&row.mode==='advanced')assert.ok(row.candidate.timelineFields.includes('modified'),JSON.stringify(row));
    }
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(workspace,{recursive:true,force:true});}
}
