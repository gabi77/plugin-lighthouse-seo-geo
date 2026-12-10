// Feed inspection is bounded and intentionally not a complete RSS/Atom validator.
import {SaxesParser} from 'saxes';
const ATOM='http://www.w3.org/2005/Atom';
const DC='http://purl.org/dc/elements/1.1/';
export const FEED_XML_LIMITS=Object.freeze({entries:2000,depth:64,fieldChars:4096,bytes:2*1024*1024,linkSamples:100});
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function instant(y,m,d,h,min,s,offset,fraction=0){
  if(y<1||m<1||m>12||d<1||d>31||h>23||min>59||s>59)return null;
  const dt=new Date(0);
  dt.setUTCFullYear(y,m-1,d);dt.setUTCHours(h,min,s,fraction);
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d)return null;
  return dt.getTime()-offset*60000;
}
function offsetValue(sign,h,m){
  if(+h>23||+m>59)return null;
  return (sign==='-'?-1:1)*(+h*60+ +m);
}
export function feedDate(value,format){
  if(typeof value!=='string')return null;
  let m;
  if(format==='iso'){
    m=/^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?([Zz]|([+-])(\d{2}):(\d{2}))$/.exec(value.trim());
    if(!m)return null;
    const offset=/^z$/i.test(m[8])?0:offsetValue(m[9],m[10],m[11]);
    if(offset===null)return null;
    return instant(+m[1],+m[2],+m[3],+m[4],+m[5],+m[6],offset,+(m[7]||'').padEnd(3,'0').slice(0,3));
  }
  m=/^(?:(Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s+)?(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{2}|\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?\s+(UT|GMT|[ECMP][SD]T|[+-]\d{4})$/i.exec(value.trim());
  if(!m)return null;
  const zones={UT:0,GMT:0,EST:-300,EDT:-240,CST:-360,CDT:-300,MST:-420,MDT:-360,PST:-480,PDT:-420};
  const zone=m[8].toUpperCase();
  const offset=Object.hasOwn(zones,zone)?zones[zone]:offsetValue(zone[0],zone.slice(1,3),zone.slice(3));
  if(offset===null)return null;
  const year=m[4].length===2?(+m[4]<50?2000:1900)+ +m[4]:+m[4];
  return instant(year,months.findIndex(x=>x.toLowerCase()===m[3].toLowerCase())+1,+m[2],+m[5],+m[6],+(m[7]||0),offset);
}
export function inspectFeed(xml,{now=Date.now(),limits=FEED_XML_LIMITS}={}){
  const blank={status:'unverified',format:null};
  if(typeof xml!=='string')return {...blank,reason:'xml-unavailable'};
  if(Buffer.byteLength(xml)>limits.bytes)return {...blank,reason:'xml-size-limit'};
  const parser=new SaxesParser({xmlns:true}),stack=[],ids=new Set(),linkSample=new Set();
  let linkSampleLimited=false;
  const datedEntries=[];let datedEntriesLimited=false;
  const rememberLink=value=>{
    if(typeof value!=='string'||value.length>limits.fieldChars||!/^https?:\/\//i.test(value.trim()))return;
    try{const u=new URL(value.trim());if(u.username||u.password)return;u.hash='';if(!linkSample.has(u.href)){if(linkSample.size>=limits.linkSamples)linkSampleLimited=true;else linkSample.add(u.href);}return u.href;}catch{}
  };
  let format=null,channelCount=0,entry=null,field=null,stop=null,rootSeen=false,failed=false;
  const stats={entries:0,missingIdentifiers:0,duplicateIdentifiers:0,missingDates:0,invalidOrUnsupportedDates:0,futureDates:0,newestPublication:null,newestUpdate:null};
  const match=(tag,local,uri)=>tag?.local===local&&tag?.uri===uri;
  const max=(old,value)=>old===null||value>old?value:old;
  const abort=reason=>{stop=reason;throw new Error('feed inspection stopped');};
  parser.on('doctype',()=>abort('doctype-not-supported'));
  parser.on('error',()=>{failed=true;throw new Error('malformed XML');});
  parser.on('opentag',tag=>{
    stack.push(tag);
    if(stack.length>limits.depth)abort('xml-depth-limit');
    if(stack.length===1){
      rootSeen=true;
      if(match(tag,'rss','')&&tag.attributes.version?.value==='2.0')format='rss';
      else if(match(tag,'feed',ATOM))format='atom';
      else abort('unsupported-feed-format');
    }
    if(format==='rss'&&stack.length===2&&match(tag,'channel',''))channelCount++;
    const entryStart=format==='rss'?stack.length===3&&match(stack[1],'channel','')&&match(tag,'item',''):
      stack.length===2&&match(tag,'entry',ATOM);
    if(entryStart){
      if(stats.entries>=limits.entries)abort('entry-limit');
      entry={depth:stack.length,ids:[],dates:[],links:new Set()};return;
    }
    if(!entry||stack.length!==entry.depth+1)return;
    let kind=null,dateFormat=null;
    if(format==='rss'){
      if(match(tag,'guid','')||match(tag,'link',''))kind=tag.local;
      else if(match(tag,'pubDate','')){kind='publication';dateFormat='rss';}
      else if(match(tag,'date',DC)){kind='publication';dateFormat='iso';}
    }else if(tag.uri===ATOM){
      if(tag.local==='link' && (!tag.attributes.rel || tag.attributes.rel.value==='alternate') && (!tag.attributes.type || /^(text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(tag.attributes.type.value))) {
        const link=rememberLink(tag.attributes.href?.value);if(link)entry.links.add(link);
      }
      if(tag.local==='id')kind='id';
      else if(tag.local==='published'||tag.local==='updated'){kind=tag.local==='published'?'publication':'update';dateFormat='iso';}
    }
    if(kind)field={kind,dateFormat,depth:stack.length,value:''};
  });
  const append=text=>{
    if(!field)return;
    if(field.value.length+text.length>limits.fieldChars)abort('field-limit');
    field.value+=text;
  };
  parser.on('text',append);parser.on('cdata',append);
  parser.on('closetag',()=>{
    if(field&&field.depth===stack.length){
      const value=field.value.trim();
      if(field.dateFormat)entry.dates.push({kind:field.kind,value,format:field.dateFormat});
      else if(value){entry.ids.push({kind:field.kind,value});if(field.kind==='link'){const link=rememberLink(value);if(link)entry.links.add(link);}}
      field=null;
    }
    if(entry&&entry.depth===stack.length){
      stats.entries++;
      const id=entry.ids.find(x=>x.kind==='guid'||x.kind==='id')||entry.ids.find(x=>x.kind==='link');
      if(!id)stats.missingIdentifiers++;
      else if(ids.has(id.value))stats.duplicateIdentifiers++;
      else ids.add(id.value);
      if(!entry.dates.length)stats.missingDates++;
      const validDates=[];
      for(const date of entry.dates){
        const timestamp=feedDate(date.value,date.format);
        if(timestamp===null){stats.invalidOrUnsupportedDates++;continue;}
        if(timestamp>now){stats.futureDates++;continue;}
        if(validDates.length<20)validDates.push({kind:date.kind,value:new Date(timestamp).toISOString()});else datedEntriesLimited=true;
        const key=date.kind==='publication'?'newestPublication':'newestUpdate';
        stats[key]=max(stats[key],timestamp);
      }
      if(entry.links.size===1&&validDates.length){if(datedEntries.length<limits.linkSamples)datedEntries.push({url:[...entry.links][0],dates:validDates});else datedEntriesLimited=true;}
      entry=null;
    }
    stack.pop();
  });
  try{parser.write(xml).close();}catch{
    return {...blank,format,reason:stop||(failed?'malformed-xml':'xml-parse-error')};
  }
  if(!rootSeen||!format)return {...blank,reason:'unsupported-feed-format'};
  if(format==='rss'&&channelCount!==1)return {status:'invalid-structure',format,reason:'rss-channel-count'};
  const ageDays=value=>value===null?null:Math.floor((now-value)/86400000);
  return {status:'inspected',format,...stats,linkSample:[...linkSample],linkSampleLimited,datedEntries,datedEntriesLimited,
    newestPublication:stats.newestPublication===null?null:new Date(stats.newestPublication).toISOString(),
    newestUpdate:stats.newestUpdate===null?null:new Date(stats.newestUpdate).toISOString(),
    publicationAgeDays:ageDays(stats.newestPublication),updateAgeDays:ageDays(stats.newestUpdate)};
}
