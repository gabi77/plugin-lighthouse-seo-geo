// Usage: node --expose-gc scripts/benchmark-document.js [reference checkout]
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
if(args[0]==='--worker'){
  const {documentModel,elementEvidence}=await import(pathToFileURL(join(args[1],'packages/core/document.js')).href);
  const size=Number(args[2]);
  const html='<main>'+Array.from({length:size},(_,i)=>'<div><a href="/'+i+'">Item</a></div>').join('')+'</main><script type="application/ld+json">'+JSON.stringify(Array.from({length:size},(_,i)=>({'@id':'#'+i,'@type':'Offer',price:i})))+'</script>';
  const durations=[];
  let digest;
  for(let sample=0;sample<4;sample++){
    global.gc?.();
    const start=performance.now();
    const model=documentModel(html,'https://example.com/');
    const out=[];
    for(let i=0;i<100;i++)out.push(model.all('a').length);
    for(let i=0;i<size;i++)out.push(model.dereference({'@id':'#'+i}).price);
    for(const node of model.all('div').slice(0,200))out.push(elementEvidence(node).selector);
    durations.push(performance.now()-start);
    digest=createHash('sha256').update(JSON.stringify(out)).digest('hex');
  }
  const sorted=durations.slice(1).sort((a,b)=>a-b);
  console.log(JSON.stringify({size,medianMs:sorted[1],samplesMs:durations.slice(1),maxRssKiB:process.resourceUsage().maxRSS,digest}));
}else{
  const candidate=resolve('.');
  const reference=args[0]?resolve(args[0]):null;
  const run=(checkout,size)=>JSON.parse(execFileSync(process.execPath,['--expose-gc',fileURLToPath(import.meta.url),'--worker',checkout,String(size)],{encoding:'utf8',timeout:120000}));
  for(const size of [100,1000,5000]){
    const current=run(candidate,size);
    const baseline=reference?run(reference,size):null;
    if(baseline)assert.equal(current.digest,baseline.digest,'Lookup results changed');
    console.log(JSON.stringify({candidate:current,baseline,elapsedDeltaMs:baseline?current.medianMs-baseline.medianMs:null}));
  }
}
