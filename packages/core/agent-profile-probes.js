// Optional, explicitly identified public diagnostic requests. No credentials, retries or redirects.
import {robotDecisions} from './robots.js';
import robotsParser from 'robots-parser';
import {userAgent} from './user-agent.js';
import {documentModel,clean,text} from './document.js';
const PROFILES=['Googlebot','bingbot','OAI-SearchBot','Claude-SearchBot','PerplexityBot'];
const LIMITS=Object.freeze({profiles:5,bytes:1024*1024,budgetMs:12000,requestMs:3500});
const cancel=body=>{try{body?.cancel().catch(()=>{});}catch{}};
const safe=value=>{try{const u=new URL(value);if(!/^https?:$/.test(u.protocol)||u.username||u.password)return null;u.hash='';return u;}catch{return null;}};
const timeout=(promise,signal)=>new Promise((resolve,reject)=>{
  if(signal.aborted){reject(signal.reason);return;}
  const abort=()=>reject(signal.reason);
  signal.addEventListener('abort',abort,{once:true});
  Promise.resolve(promise).then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort));
});
async function observe(url,profile,fetcher,signal,limits){
  let reader;
  try{
    // Do not claim to be the actual crawler; the diagnostic product identifies itself.
    const response=await timeout(fetcher(url,{redirect:'manual',signal,headers:{'User-Agent':userAgent(profile?'profile-test '+profile:'public-baseline'),Accept:'text/html,application/xhtml+xml'}}),signal);
    const status=response.status;
    if(status!==200){cancel(response.body);return {status,kind:[301,302,303,307,308].includes(status)?'redirect-not-followed':'http-response'};}
    if(!/text\/html|application\/xhtml\+xml/i.test(response.headers.get('content-type')||'')){cancel(response.body);return {status,kind:'non-html'};}
    reader=response.body?.getReader();
    const chunks=[];let size=0;
    while(reader){const {done,value}=await timeout(reader.read(),signal);if(done)break;size+=value.byteLength;if(size>limits.bytes)return {status,kind:'size-limit'};chunks.push(value);}
    const html=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
    const m=documentModel(html,url),main=m.all('main')[0]||m.nodes.find(n=>n.attrs?.some(a=>a.name==='role'&&a.value==='main'));
    return {status,kind:'html-observed',title:clean(m.titles.map(text).join(' ')).slice(0,300),
      mainCharacters:main?clean(text(main)).length:null,canonical:m.links.filter(x=>x.rel.includes('canonical')).slice(0,5).map(x=>{const target=safe(m.resolve(x.href));if(!target)return null;target.search='';return target.href;}).filter(Boolean)};
  }catch{return {status:null,kind:signal.aborted?'timeout':'unverified'};}
  finally{if(reader){try{reader.cancel().catch(()=>{});}catch{}}}
}
export async function inspectAgentProfiles(pageUrl,robots,{fetcher=fetch,limits=LIMITS}={}){
  const report={status:'unverified',scope:'transparent-profile-tests-not-real-crawlers',requests:0,baseline:null,rows:[]};
  const page=safe(pageUrl);if(!page||!robots||!['ok','absent'].includes(robots.state))return report;
  // Do not send profile tests when policy denies or is unknown; do not retry any block.
  const decisions=robotDecisions(robots,page.href);
  const ownPolicy=robotsParser(new URL('/robots.txt',page.href).href,robots.body||'');
  if(ownPolicy.isAllowed(page.href,'LighthouseSeoGeoAudit')!==true)return {...report,reason:'diagnostic-policy-not-allowed'};
  const budget=AbortSignal.timeout(limits.budgetMs);
  const run=async profile=>{report.requests++;return observe(page.href,profile,fetcher,AbortSignal.any([budget,AbortSignal.timeout(limits.requestMs)]),limits);};
  report.baseline=await run(null);
  if(report.baseline.kind!=='html-observed'){report.status='partial';return report;}
  for(const token of PROFILES.slice(0,limits.profiles)){
    const allowed=decisions.find(x=>x.agent===token)?.allowed;
    if(allowed!==true){report.rows.push({profile:token,allowed:allowed??null,kind:'policy-not-tested'});continue;}
    if(budget.aborted){report.rows.push({profile:token,allowed,kind:'budget-not-tested'});continue;}
    const observation=await run(token);
    const differences=observation.kind==='html-observed'?['title','mainCharacters','canonical'].filter(k=>JSON.stringify(observation[k])!==JSON.stringify(report.baseline[k])):[];
    report.rows.push({profile:token,allowed,...observation,differences});
    if([401,403,429,503].includes(observation.status)){
      const remaining=PROFILES.slice(0,limits.profiles).slice(report.rows.length);
      for(const profile of remaining)report.rows.push({profile,allowed:decisions.find(x=>x.agent===profile)?.allowed??null,kind:'stopped-after-protection'});
      report.status='partial';return report;
    }
  }
  report.status=report.rows.every(x=>x.kind==='html-observed'||x.kind==='policy-not-tested')?'completed':'partial';
  return report;
}
