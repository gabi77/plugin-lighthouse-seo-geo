// Opt-in resource diagnostics. Cold worker per audit; local fixture only.
import {fork} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,mkdir,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readTreeMemory,readCgroupMemory,createMemoryAccumulator,countSurvivingProcesses} from './resource-memory.js';

const script=fileURLToPath(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const modes=['native-basic','basic','native-advanced','advanced'];
const median=values=>{const a=[...values].sort((a,b)=>a-b);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null;};

async function worker(mode,url,output){
 const send=(type,data)=>process.send?.({type,...data});
 const mark=name=>send('phase',{name,memory:process.memoryUsage(),elapsedMs:performance.now()-start});
 const start=performance.now();
 mark('start');
 let lhr,customAudits=0;
 if(mode.startsWith('native-')){
  const [{default:lighthouse,generateReport},{launch}]=await Promise.all([import('lighthouse'),import('chrome-launcher')]);
  const categories=['seo','accessibility','agentic-browsing',...(mode==='native-advanced'?['performance']:[])];
  mark('setup');
  const chrome=await launch({chromeFlags:['--headless=new',...(process.env.CHROME_NO_SANDBOX==='1'?['--no-sandbox']:[])]});
  mark('chromeLaunch');
  try{
   const result=await lighthouse(url,{port:chrome.port,locale:'en-US',output:'json',logLevel:'error'},{extends:'lighthouse:default',settings:{onlyCategories:categories}});
   lhr=result?.lhr;
   if(!lhr||lhr.runtimeError)throw new Error(lhr?.runtimeError?.message||'Missing native report');
   mark('lighthouse');
  }finally{await chrome.kill();mark('chromeShutdown');}
  const html=generateReport(lhr,'html'),json=JSON.stringify(lhr,null,2);
  mark('reportGeneration');
  await writeFile(join(output,'audit.report.html'),html);
  await writeFile(join(output,'audit.report.json'),json);
  mark('reportExport');
 }else{
  const {auditUrl}=await import('./audit.js');
  const result=await auditUrl(url,{output,language:'en',basicMode:mode==='basic',chromeFlags:process.env.CHROME_NO_SANDBOX==='1'?['--no-sandbox']:[],measurePhases:true,onPhase:mark});
  lhr=result.lhr;
  customAudits=JSON.parse(await readFile(join(output,'audit.findings.json'),'utf8')).audits.length;
 }
 const errors=Object.values(lhr.audits).filter(a=>a.scoreDisplayMode==='error').map(a=>a.id);
 const bytes={html:(await stat(join(output,'audit.report.html'))).size,json:(await stat(join(output,'audit.report.json'))).size};
 mark('complete');
 send('result',{elapsedMs:performance.now()-start,nodeMaxRssKiB:process.resourceUsage().maxRSS,bytes,customAudits,lighthouseVersion:lhr.lighthouseVersion,categories:Object.keys(lhr.categories),errors,runtimeError:lhr.runtimeError?.code??null});
}
async function run(mode,url,output){
 await mkdir(output,{recursive:true});
 return new Promise(resolve=>{
  const child=fork(script,['--worker',mode,url,output],{execArgv:[],stdio:['ignore','inherit','inherit','ipc'],detached:process.platform==='linux'});
  const accumulator=createMemoryAccumulator(),boundaries=[],observed=new Map();
  let phase='startup',result=null,error=null,done=false,samplingErrors=0;
  const before=readCgroupMemory();
  const sample=()=>{try{const row=readTreeMemory(child.pid);for(const p of row?.observed??[])observed.set(p.pid+':'+p.start,p);accumulator.add(phase,row);}catch{samplingErrors++;}};
  const timer=setInterval(sample,500);
  const timeout=setTimeout(()=>{
   error='audit-timeout';
   try{if(process.platform==='linux'&&child.pid)process.kill(-child.pid,'SIGKILL');else child.kill('SIGKILL');}catch{}
  },180000);
  const finish=async(code,signal)=>{
   if(done)return;done=true;clearTimeout(timeout);clearInterval(timer);
   const expected=mode==='basic'?35:mode==='advanced'?40:0;
   const valid=code===0&&!!result&&!result.runtimeError&&!result.errors.length&&result.customAudits===expected&&!error;
   const after=readCgroupMemory();
   await new Promise(resolve=>setTimeout(resolve,1000));
   resolve({mode,valid,error:error??(valid?null:'invalid-worker-result'),exitCode:code,signal,result,memory:accumulator.snapshot(),samplingErrors,boundaries,cgroup:{before,after},descendantCheck:{observed:observed.size,survivingAfterGrace:countSurvivingProcesses(observed.values()),graceMs:1000}});
  };
  child.on('message',message=>{
   if(message.type==='phase'){
    phase='after:'+message.name;
    boundaries.push({name:message.name,elapsedMs:message.elapsedMs,memory:message.memory});
    sample();
   }else if(message.type==='result'){result=message;sample();}
   else if(message.type==='error')error=message.message;
  });
  child.once('error',e=>{error=e.message;finish(null,null);});
  child.once('close',finish);
  sample();
 });
}
async function main(){
 const args=process.argv.slice(2);
 const repetitions=args.length===0?3:args.length===2&&args[0]==='--repetitions'?Number(args[1]):NaN;
 if(!Number.isInteger(repetitions)||repetitions<1||repetitions>5)throw new Error('Usage: node scripts/benchmark-resources.js [--repetitions 1..5]');
 const fixture=await readFile(join(root,'test/fixtures/good.html'),'utf8');
 const workspace=await mkdtemp(join(tmpdir(),'seo-geo-resource-'));
 const server=createServer((req,res)=>{
  if(req.url==='/'){res.writeHead(200,{'content-type':'text/html'});res.end(fixture);}
  else if(req.url==='/robots.txt'){res.writeHead(200,{'content-type':'text/plain'});res.end('User-agent: *\nDisallow:\n');}
  else{res.writeHead(404);res.end();}
 });
 const rows=[];
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const url='http://127.0.0.1:'+server.address().port+'/';
  for(let repetition=0;repetition<repetitions;repetition++){
   const order=[...modes.slice(repetition%modes.length),...modes.slice(0,repetition%modes.length)];
   for(const mode of order){
    const row=await run(mode,url,join(workspace,repetition+'-'+mode));
    rows.push({repetition:repetition+1,...row});
    console.log(JSON.stringify({mode,repetition:repetition+1,valid:row.valid,memory:row.memory,error:row.error}));
   }
  }
  const summaries=modes.map(mode=>{
   const values=rows.filter(row=>row.mode===mode&&row.valid);
   const pss=values.map(row=>row.memory.peakPssKiB);
   return {mode,completed:values.length,expected:repetitions,pssCoveredRuns:pss.filter(Number.isFinite).length,
    medianSampledPssKiB:pss.length===repetitions&&pss.every(Number.isFinite)?median(pss):null,
    medianSampledRssKiB:values.length===repetitions&&values.every(x=>Number.isFinite(x.memory.peakRssKiB))?median(values.map(x=>x.memory.peakRssKiB)):null,
    medianNodeMaxRssKiB:median(values.map(x=>x.result.nodeMaxRssKiB)),medianElapsedMs:median(values.map(x=>x.result.elapsedMs))};
  });
  const categories=['seo','accessibility','agentic-browsing','performance'];
  const nativeCategories=row=>row.result.categories.filter(c=>categories.includes(c)).sort().join(',');
  const comparable=rows.every(row=>row.valid)&&new Set(rows.map(row=>row.result?.lighthouseVersion)).size===1&&['basic','advanced'].every(mode=>new Set(rows.filter(row=>row.mode===mode||row.mode==='native-'+mode).map(nativeCategories)).size===1);
  const report={schemaVersion:1,node:process.version,platform:process.platform,repetitions,comparable,
   limitations:['Local fixture, sequential cold workers; not a production capacity test.',
    'PSS samples require every observed process to be readable. Transient or reparented children may be missed; sampling is not an exact peak.',
    'RSS double-counts shared pages. PSS and RSS peaks may occur at different times.',
    'Residual process checks only cover sampled descendant identities, one second after worker exit; missed and reparented children may escape observation.',
    'Phase labels are last received boundary; IPC delay and sampling can blur attribution. Node heap/external memory is sampled only at boundaries.',
    'cgroup values are read-only and may cover the runner or other workloads; peak is not an isolated per-audit measure.',
    'Native controls select the same native categories as Basic or Advanced, but custom artifacts, enrichment and extra exports are absent. Differences reflect the whole plugin pipeline, not solely JS heap.'],
   summaries,rows};
  await mkdir(join(root,'reports'),{recursive:true});
  await writeFile(join(root,'reports/resource-profile.json'),JSON.stringify(report,null,2)+'\n');
  if(!comparable)process.exitCode=1;
 }finally{server.closeAllConnections();if(server.listening)await new Promise(resolve=>server.close(resolve));await rm(workspace,{recursive:true,force:true});}
}
if(process.argv[2]==='--worker'){
 try{await worker(...process.argv.slice(3));}
 catch(error){process.send?.({type:'error',message:String(error.message||error)});process.exitCode=1;}
 finally{if(process.connected)process.disconnect();}
}else await main();
