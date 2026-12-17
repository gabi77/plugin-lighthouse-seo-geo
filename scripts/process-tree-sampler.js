import {readdirSync,readFileSync} from 'node:fs';

// /proc stat comm can contain spaces and closing parentheses.
export function parseProcessStat(stat){
 const end=stat.lastIndexOf(')');
 const pid=Number(stat.slice(0,stat.indexOf(' ')));
 const fields=stat.slice(end+2).trim().split(/\s+/);
 const ppid=Number(fields[1]),cpuTicks=Number(fields[11])+Number(fields[12]),start=fields[19];
 if(!Number.isSafeInteger(pid)||!Number.isSafeInteger(ppid)||!Number.isFinite(cpuTicks)||!start)return null;
 return {pid,ppid,cpuTicks,start};
}
export function collectDescendants(processes,root){
 const byParent=new Map();
 for(const p of processes){
  const children=byParent.get(p.ppid)||[];
  children.push(p);byParent.set(p.ppid,children);
 }
 const queue=[root],seen=new Set(queue),result=[];
 for(let i=0;i<queue.length;i++)for(const child of byParent.get(queue[i])||[]){
  if(seen.has(child.pid))continue;
  seen.add(child.pid);queue.push(child.pid);result.push(child);
 }
 return result;
}
export function startProcessTreeSampler(root,{intervalMs=500}={}){
 const ticks=new Map();
 let samples=0,peakTreeRssKiB=0,peakDescendantRssKiB=0,peakDescendants=0,failedSamples=0;
 let timer;
 function sample(){
  try{
   const processes=[];
   for(const name of readdirSync('/proc')){
    if(!/^\d+$/.test(name))continue;
    try{const p=parseProcessStat(readFileSync('/proc/'+name+'/stat','utf8'));if(p)processes.push(p);}catch{/* process exited or unreadable */}
   }
   if(!processes.some(p=>p.pid===root)){failedSamples++;return;}
   const descendants=collectDescendants(processes,root);
   let descendantRss=0;
   for(const p of descendants){
    const key=p.pid+':'+p.start;
    ticks.set(key,Math.max(ticks.get(key)||0,p.cpuTicks));
    descendantRss+=rss(p.pid);
   }
   peakDescendantRssKiB=Math.max(peakDescendantRssKiB,descendantRss);
   peakTreeRssKiB=Math.max(peakTreeRssKiB,descendantRss+rss(root));
   peakDescendants=Math.max(peakDescendants,descendants.length);
   samples++;
  }catch{failedSamples++;}
 }
 function rss(pid){
  try{return Number(/^VmRSS:\s+(\d+)\s+kB/m.exec(readFileSync('/proc/'+pid+'/status','utf8'))?.[1]||0);}catch{return 0;}
 }
 if(process.platform==='linux'){sample();timer=setInterval(sample,intervalMs);timer.unref();}
 return {stop(){if(timer){clearInterval(timer);timer=undefined;sample();}},snapshot(){
  return {status:samples?'sampled':'unavailable',intervalMs,samples,failedSamples,
   descendantCpuTicks:samples?[...ticks.values()].reduce((a,b)=>a+b,0):null,
   peakTreeRssKiB:samples?peakTreeRssKiB:null,peakDescendantRssKiB:samples?peakDescendantRssKiB:null,peakDescendants:samples?peakDescendants:null,
   limitations:'Sampled Linux process tree; short-lived or reparented children may be missed; CPU ticks include observed process lifetime; RSS double-counts shared pages; sampling adds overhead.'};
 }};
}
