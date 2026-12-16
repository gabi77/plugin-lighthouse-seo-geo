// Same-origin GET requests only, after Lighthouse's measurement.
import {gunzipSync} from 'node:zlib';
import {inspectFeed,FEED_XML_LIMITS} from './feed-inspection.js';
import {userAgent} from './user-agent.js';
export const FEED_FETCH_LIMITS=Object.freeze({feeds:4,requests:8,redirects:3,bytes:2*1024*1024,budgetMs:15000,requestMs:5000});
const safeUrl=(value,base)=>{
  try{
    const u=new URL(value,base);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;
    u.hash='';return u;
  }catch{return null;}
};
function untilAbort(promise,signal){
  if(signal.aborted)return Promise.reject(signal.reason);
  return new Promise((resolve,reject)=>{
    const onAbort=()=>reject(signal.reason);
    signal.addEventListener('abort',onAbort,{once:true});
    Promise.resolve(promise).then(resolve,reject).finally(()=>signal.removeEventListener('abort',onAbort));
  });
}
const cancel=body=>{try{body?.cancel().catch(()=>{});}catch{}};
export async function inspectDeclaredFeeds(discovery,pageUrl,{fetcher=fetch,limits=FEED_FETCH_LIMITS,now=Date.now()}={}){
  const report={schemaVersion:1,scope:'same-origin-declared-feeds',status:'unverified',requests:0,results:[]};
  const page=safeUrl(pageUrl);
  if(!page||!Array.isArray(discovery?.feeds))return {...report,reason:'discovery-unavailable'};
  if(discovery.status==='unverified')return {...report,reason:'discovery-unavailable'};
  if(!discovery.feeds.length)return {...report,status:discovery.status==='partial'?'partial':'not-declared'};
  const budget=AbortSignal.timeout(limits.budgetMs),seen=new Map();
  let selected=0;
  async function retrieve(url){
    let current=url;
    const visited=new Set();
    for(let hop=0;hop<=limits.redirects;hop++){
      if(visited.has(current.href))return {status:'unverified',reason:'redirect-limit'};
      visited.add(current.href);
      if(budget.aborted)return {status:'unverified',reason:'time-budget'};
      if(report.requests>=limits.requests)return {status:'unverified',reason:'request-limit'};
      const signal=AbortSignal.any([budget,AbortSignal.timeout(limits.requestMs)]);
      report.requests++;
      let reader;
      try{
        const response=await untilAbort(fetcher(current.href,{method:'GET',redirect:'manual',signal,headers:{'User-Agent':userAgent('feed-inspection'),Accept:'application/rss+xml,application/atom+xml,application/xml,text/xml;q=0.9,*/*;q=0.1'}}),signal);
        const httpStatus=response.status;
        if([301,302,303,307,308].includes(httpStatus)){
          cancel(response.body);
          const location=response.headers.get('location');
          const next=location?safeUrl(location,current):null;
          if(!next||next.origin!==page.origin)return {status:'unverified',httpStatus,reason:'redirect-outside-origin-or-invalid'};
          if(hop===limits.redirects)return {status:'unverified',httpStatus,reason:'redirect-limit'};
          current=next;continue;
        }
        if(httpStatus!==200){
          cancel(response.body);
          return {status:[404,410].includes(httpStatus)?'absent':'unverified',httpStatus,reason:'http-status'};
        }
        const contentType=(response.headers.get('content-type')||'').slice(0,200);
        if(/(?:text\/html|application\/xhtml\+xml)/i.test(contentType)){
          cancel(response.body);return {status:'unverified',httpStatus,reason:'html-or-challenge'};
        }
        reader=response.body?.getReader();
        const chunks=[];let size=0;
        if(reader)while(true){
          const {done,value}=await untilAbort(reader.read(),signal);
          if(done)break;
          size+=value.byteLength;
          if(size>limits.bytes)return {status:'unverified',httpStatus,reason:'transfer-size-limit'};
          chunks.push(value);
        }
        let bytes=Buffer.concat(chunks);
        if(bytes[0]===0x1f&&bytes[1]===0x8b){
          try{bytes=gunzipSync(bytes,{maxOutputLength:limits.bytes});}
          catch{return {status:'unverified',httpStatus,reason:'gzip-invalid-or-size-limit'};}
        }
        let xml;
        try{xml=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
        catch{return {status:'unverified',httpStatus,reason:'unsupported-encoding'};}
        if(/^\s*(?:<\?xml[^?]*\?>\s*)?<(?:!doctype\s+html|html)\b/i.test(xml))
          return {status:'unverified',httpStatus,reason:'html-or-challenge'};
        const inspection=inspectFeed(xml,{now,limits:{...FEED_XML_LIMITS,bytes:limits.bytes}});
        return {status:inspection.status,httpStatus,bytes:bytes.length,contentType,inspection};
      }catch{return {status:'unverified',reason:budget.aborted?'time-budget':signal.aborted?'request-timeout':'network-error'};}
      finally{if(reader){try{reader.cancel().catch(()=>{});}catch{}}}
    }
    return {status:'unverified',reason:'redirect-limit'};
  }
  for(const feed of discovery.feeds){
    const url=safeUrl(feed.url);
    const base={url:feed.url,declaredFormat:feed.format};
    if(!url||url.origin!==page.origin){report.results.push({...base,status:'unverified',reason:'outside-origin'});continue;}
    if(!seen.has(url.href)){
      if(selected>=limits.feeds){report.results.push({...base,status:'unverified',reason:'feed-limit'});continue;}
      selected++;seen.set(url.href,await retrieve(url));
    }
    const result=seen.get(url.href);
    const mismatch=!!result.inspection?.format&&result.inspection.format!==feed.format;
    report.results.push({...base,...result,formatMismatch:mismatch});
  }
  report.status=discovery.status==='partial'||report.results.some(r=>r.status==='unverified')?'partial':'completed';
  return report;
}
