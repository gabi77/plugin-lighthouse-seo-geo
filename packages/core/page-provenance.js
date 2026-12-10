// Compare dates only for the audited URL; site-wide newest dates are not page dates.
import {feedDate} from './feed-inspection.js';
const safe=v=>{try{const u=new URL(v);if(!/^https?:$/.test(u.protocol)||u.username||u.password)return null;u.hash='';return u.href;}catch{return null;}};
const date=v=>typeof v==='string'?feedDate(v,'iso'):null;
export function correlatePageDates(pageUrl,advanced,feeds,files){
  const report={status:'unverified',observations:[],differences:[],limited:false};
  const page=safe(pageUrl);if(!page)return report;
  const add=(source,kind,value)=>{
    if(report.observations.length>=100){report.limited=true;return;}
    if(typeof value==='string'&&value.length<=100)report.observations.push({source,kind,value});
  };
  for(const file of files?.sitemaps||[]){
    const p=file.inspection;if(p?.state!=='parsed'||p.truncated)continue;
    if(p.pageLastmodLimited)report.limited=true;
    for(const value of p.pageLastmod||[])add(file.url,'update',value);
  }
  for(const result of feeds?.results||[]){
    const p=result.inspection;if(p?.status!=='inspected')continue;
    if(p.datedEntriesLimited)report.limited=true;
    for(const entry of p.datedEntries||[])if(safe(entry.url)===page)
      for(const d of entry.dates||[])add(result.url,d.kind,d.value);
  }
  // An explicitly scoped visible date and its structured counterpart were matched by identity.
  // Only ids whose document URL is the audited page qualify for this cross-source diagnostic.
  for(const row of advanced?.dates?.rows||[])if(safe(row.id)===page){
    const kind=row.field==='datePublished'?'publication':'update';
    add('rendered-jsonld',kind,row.declared);add('visible-datetime',kind,row.visible);
  }
  for(const kind of ['publication','update']){
    const values=report.observations.filter(x=>x.kind===kind);
    const instants=values.map(x=>({...x,instant:date(x.value)})).filter(x=>x.instant!==null);
    if(new Set(instants.map(x=>x.source)).size>=2&&new Set(instants.map(x=>x.instant)).size>1)
      report.differences.push({kind,sources:instants.map(({source,value})=>({source,value})),interpretation:'review-declared-dates-not-proof-of-staleness'});
  }
  report.status=report.limited?'partial':report.observations.length?'observed':'unverified';
  return report;
}
export function contentResourceEvidence(lhr,advanced){
  const gaps=[...(advanced?.structured?.rows||[]).filter(r=>r.kind==='initial-only'||r.kind==='field-removed').map(r=>({id:r.id,field:r.field||null})),...(advanced?.answers?.rows||[]).filter(r=>r.initialMatch===true&&r.renderedMatch!==true).map(r=>({question:r.question}))].slice(0,50);
  if(!gaps.length)return {status:'not-applicable',rows:[],gaps:[],causationEstablished:false};
  const items=lhr?.audits?.['network-requests']?.details?.items;
  if(!Array.isArray(items))return {status:'unverified',rows:[],gaps,causationEstablished:false};
  const rows=[];let limited=false;
  for(const item of items){
    if(!['script','xhr','fetch'].includes(String(item.resourceType).toLowerCase())||!(Number(item.statusCode)>=400||item.failed===true))continue;
    const url=safe(item.url);if(!url)continue;
    if(rows.length>=50){limited=true;break;}
    const u=new URL(url);u.search='';
    rows.push({url:u.href,type:item.resourceType,status:Number(item.statusCode)||null});
  }
  return {status:limited?'partial':'observed',rows,gaps,causationEstablished:false};
}
