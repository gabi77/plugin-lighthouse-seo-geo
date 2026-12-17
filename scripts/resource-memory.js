// Diagnostic-only Linux memory sampling. Never interpret a partial PSS sum as a peak.
import {readdirSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {collectDescendants,parseProcessStat} from './process-tree-sampler.js';

export function parseMemoryKiB(text,key){
 const line=text.split('\n').find(line=>line.startsWith(key+':'));
 const match=line?.match(/:\s+(\d+)\s+kB\s*$/);
 if(!match)return null;
 const n=Number(match[1]);
 return Number.isSafeInteger(n)?n:null;
}
export function summarizeMemory(rows){
 const sum=key=>rows.length&&rows.every(row=>Number.isFinite(row[key]))?rows.reduce((n,row)=>n+row[key],0):null;
 return {rssKiB:sum('rssKiB'),pssKiB:sum('pssKiB'),rootPssKiB:rows[0]?.pssKiB??null,
   descendantPssKiB:rows.length&&rows.slice(1).every(row=>Number.isFinite(row.pssKiB))?rows.slice(1).reduce((n,row)=>n+row.pssKiB,0):null,
   processes:rows.length,pssReadable:rows.filter(row=>Number.isFinite(row.pssKiB)).length};
}
export function readTreeMemory(root){
 if(process.platform!=='linux')return null;
 const processes=[];
 for(const name of readdirSync('/proc')){
  if(!/^\d+$/.test(name))continue;
  try{const p=parseProcessStat(readFileSync('/proc/'+name+'/stat','utf8'));if(p)processes.push(p);}catch{}
 }
 const parent=processes.find(p=>p.pid===root);
 if(!parent)return null;
 const read=(pid,file,key)=>{try{return parseMemoryKiB(readFileSync('/proc/'+pid+'/'+file,'utf8'),key);}catch{return null;}};
 const descendants=collectDescendants(processes,root);
 const rows=[parent,...descendants].map(p=>{
  const rssKiB=read(p.pid,'status','VmRSS'),pssKiB=read(p.pid,'smaps_rollup','Pss');
  try{if(parseProcessStat(readFileSync('/proc/'+p.pid+'/stat','utf8'))?.start===p.start)return {rssKiB,pssKiB};}catch{}
  return {rssKiB:null,pssKiB:null};
 });
 return {...summarizeMemory(rows),observed:descendants.map(({pid,start})=>({pid,start}))};
}
export function countSurvivingProcesses(observed){
 if(process.platform!=='linux')return null;
 let alive=0;
 for(const {pid,start} of observed){
  try{
   const stat=readFileSync('/proc/'+pid+'/stat','utf8');
   const state=stat.slice(stat.lastIndexOf(')')+2).split(/\s+/)[0];
   if(parseProcessStat(stat)?.start===start&&state!=='Z'&&state!=='X')alive++;
  }catch{}
 }
 return alive;
}
export function readCgroupMemory(){
 // Standard cgroup v2 mount only. Read-only; never reset a shared high-water mark.
 if(process.platform!=='linux')return null;
 try{
  const path=readFileSync('/proc/self/cgroup','utf8').split('\n').find(line=>line.startsWith('0::'))?.slice(3);
  if(!path?.startsWith('/'))return null;
  const dir=resolve('/sys/fs/cgroup','.'+path);
  if(dir!=='/sys/fs/cgroup'&&!dir.startsWith('/sys/fs/cgroup/'))return null;
  const read=name=>{try{const value=readFileSync(resolve(dir,name),'utf8').trim();const n=Number(value);return /^\d+$/.test(value)&&Number.isSafeInteger(n)?n:null;}catch{return null;}};
  const currentBytes=read('memory.current'),peakBytes=read('memory.peak');
  if(currentBytes===null&&peakBytes===null)return null;
  return {path,currentBytes,peakBytes,scope:'worker and/or shared cgroup; isolation not verified; peak since creation or external reset'};
 }catch{return null;}
}
export function createMemoryAccumulator(){
 const phases={};let samples=0,completePssSamples=0,peakPssKiB=null,peakRssKiB=null,peakPssBreakdown=null;
 const max=(a,b)=>b===null?a:a===null?b:Math.max(a,b);
 return {add(phase,row){
  if(!row)return;
  samples++;if(row.pssKiB!==null){completePssSamples++;if(peakPssKiB===null||row.pssKiB>peakPssKiB)peakPssBreakdown={rootPssKiB:row.rootPssKiB,descendantPssKiB:row.descendantPssKiB,processes:row.processes,phase};}
  peakPssKiB=max(peakPssKiB,row.pssKiB);peakRssKiB=max(peakRssKiB,row.rssKiB);
  const p=phases[phase]??={samples:0,completePssSamples:0,peakPssKiB:null,peakRssKiB:null};
  p.samples++;if(row.pssKiB!==null)p.completePssSamples++;
  p.peakPssKiB=max(p.peakPssKiB,row.pssKiB);p.peakRssKiB=max(p.peakRssKiB,row.rssKiB);
 },snapshot(){return {samples,completePssSamples,peakPssKiB,peakRssKiB,peakPssBreakdown,phases};}};
}
