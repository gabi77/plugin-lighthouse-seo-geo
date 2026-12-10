// Compare explicit identifiers only, within the already collected site sample.
import {types,clean} from './document.js';
const LIMIT=200;
const FIELD=2048;
const identityTypes=new Set(['Person','Organization','LocalBusiness']);
const articles=new Set(['Article','NewsArticle','BlogPosting']);
const values=v=>v==null?[]:Array.isArray(v)?v:[v];
const url=(v,base)=>{
  if(typeof v!=='string'||!v.trim()||v.length>FIELD)return null;
  try{const u=new URL(v,base);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}
};
const boundedString=v=>typeof v==='string'&&v.length<=FIELD?clean(v):'';
const distinct=items=>[...new Set(items)].sort();
export function collectEditorialEntities(model){
  const records=model.entityRecords;
  const entities=[];
  let skipped=0,partial=false;
  for(const record of records){
    if(!record.schemaContext){skipped++;continue;}
    const e=record.value,id=url(e['@id'],model.baseUrl);
    if(!id)continue;
    if(entities.length>=LIMIT){partial=true;break;}
    const entityTypes=distinct(types(e).filter(t=>t.length<=FIELD));
    const identity=entityTypes.some(t=>identityTypes.has(t));
    const editorial=entityTypes.some(t=>articles.has(t));
    const references=field=>{
      const list=values(e[field]);
      if(list.length>50){partial=true;return null;}
      const refs=list.map(v=>v&&typeof v==='object'?url(v['@id'],model.baseUrl):null);
      // Names, strings and incomplete sets cannot establish an identity change.
      return refs.length&&refs.every(Boolean)?distinct(refs):null;
    };
    const profiles=values(e.sameAs);
    if(profiles.length>50)partial=true;
    const sameAs=identity&&profiles.length<=50?distinct(profiles.map(v=>typeof v==='string'&&/^https?:\/\//i.test(v)?url(v):null).filter(Boolean)):[];
    entities.push({id,types:entityTypes,name:boundedString(e.name)||boundedString(e.headline),path:record.path,
      sameAs,authorIds:editorial?references('author'):null,publisherIds:editorial?references('publisher'):null});
  }
  return {entities,skipped,partial};
}
const overlap=(a,b)=>a.some(x=>b.includes(x));
const disjoint=(a,b)=>a.length&&b.length&&!overlap(a,b);
export function compareEditorialEntities(pages){
  const groups=new Map();
  const coverage={pagesObserved:0,pagesPartial:0,unsupportedContextRecords:0,repeatedIdentifiers:0,pairComparisons:0,comparisonLimited:false};
  for(const page of pages){
    if(page.state!=='ok')continue;
    coverage.pagesObserved++;
    if(page.editorialEntityCoverage?.partial)coverage.pagesPartial++;
    coverage.unsupportedContextRecords+=page.editorialEntityCoverage?.skipped||0;
    for(const entity of page.entities||[]){
      if(!entity.id)continue;
      if(!groups.has(entity.id))groups.set(entity.id,[]);
      groups.get(entity.id).push({url:page.finalUrl,...entity});
    }
  }
  const conflicts=[];
  for(const [id,occurrences] of groups){
    if(new Set(occurrences.map(o=>o.url)).size<2)continue;
    coverage.repeatedIdentifiers++;
    const names=distinct(occurrences.map(o=>o.name).filter(Boolean));
    const typeSets=distinct(occurrences.map(o=>o.types.join('|')).filter(Boolean));
    const reasons=new Set();
    pairs: for(let i=0;i<occurrences.length;i++)for(let j=i+1;j<occurrences.length;j++){
      if(coverage.pairComparisons>=20000){coverage.comparisonLimited=true;break pairs;}
      coverage.pairComparisons++;
      const a=occurrences[i],b=occurrences[j];
      if(a.url===b.url)continue;
      if(a.name&&b.name&&a.name!==b.name)reasons.add('name-difference');
      if(disjoint(a.types,b.types)&&!(a.types.some(t=>t==='Organization'||t==='LocalBusiness')&&b.types.some(t=>t==='Organization'||t==='LocalBusiness')))reasons.add('disjoint-type-declarations');
      const aPerson=a.types.includes('Person'),bPerson=b.types.includes('Person');
      const aOrg=a.types.some(t=>['Organization','LocalBusiness'].includes(t)),bOrg=b.types.some(t=>['Organization','LocalBusiness'].includes(t));
      if((aPerson&&bOrg)||(bPerson&&aOrg))reasons.add('person-organization-reference');
      if(disjoint(a.sameAs,b.sameAs))reasons.add('disjoint-sameAs-declarations');
      if(a.authorIds&&b.authorIds&&disjoint(a.authorIds,b.authorIds))reasons.add('disjoint-author-references');
      if(a.publisherIds&&b.publisherIds&&disjoint(a.publisherIds,b.publisherIds))reasons.add('disjoint-publisher-references');
    }
    if(reasons.size)conflicts.push({id,names,typeSets,reasons:[...reasons].sort(),occurrences});
  }
  return {conflicts,coverage};
}
