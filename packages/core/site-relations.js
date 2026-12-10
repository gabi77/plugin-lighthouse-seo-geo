// Analyze only observed final pages; redirects are not canonical edges.
const MAX_ALTERNATES=100;
const MAX_FINDINGS=200;
const originOf=value=>{try{return new URL(value).origin;}catch{return null;}};
const distinct=values=>[...new Set(values)].sort();
const keyOf=(a,b)=>JSON.stringify([a,b]);
export function analyzeSiteRelations(pages,origin){
  const observed=new Map(),ambiguous=new Set();
  for(const page of pages){
    if(page.state!=='ok'||originOf(page.finalUrl)!==origin)continue;
    if(observed.has(page.finalUrl)){
      const a=observed.get(page.finalUrl);
      if(JSON.stringify(a.canonical)!==JSON.stringify(page.canonical)||JSON.stringify(a.hreflang)!==JSON.stringify(page.hreflang))ambiguous.add(page.finalUrl);
    }else observed.set(page.finalUrl,page);
  }
  const canonicalPaths=[],languageDifferences=[],coverage={pagesObserved:observed.size,ambiguousPages:ambiguous.size,alternateLimitedPages:0,findingsLimited:false};
  const push=(list,item)=>{if(list.length<MAX_FINDINGS)list.push(item);else coverage.findingsLimited=true;};
  for(const [source,page] of observed){
    if(ambiguous.has(source)||page.canonical?.length!==1||page.canonical[0]===source||page.declarations?.some(d=>!d.url))continue;
    const path=[source],visited=new Set(path);let current=source,status='unverified';
    for(let i=0;i<=observed.size;i++){
      const p=observed.get(current);
      if(!p||ambiguous.has(current)){status='unverified';break;}
      if(p.declarations?.some(d=>!d.url)||p.canonical.length>1){status='ambiguous-declaration';break;}
      if(!p.canonical.length){status='no-terminal-declaration';break;}
      const next=p.canonical[0];
      if(next===current){status='self-terminal';break;}
      path.push(next);
      if(originOf(next)!==origin){status='external';break;}
      if(visited.has(next)){status='cycle';break;}
      visited.add(next);current=next;
    }
    // One-hop destination status is already owned by canonicalChecks.
    if(path.length>=3)push(canonicalPaths,{source,path,status,kind:status==='cycle'?'cycle':'chain'});
  }
  const maps=new Map();
  for(const [url,page] of observed){
    if(ambiguous.has(url))continue;
    if((page.hreflang||[]).length>MAX_ALTERNATES){coverage.alternateLimitedPages++;continue;}
    const map=new Map();
    for(const entry of page.hreflang||[]){
      const language=String(entry.language||'').trim().toLowerCase();
      if(!language||!entry.url)continue;
      if(!map.has(language))map.set(language,new Set());
      map.get(language).add(entry.url);
    }
    maps.set(url,map);
    for(const [language,targets] of map)if(targets.size>1)push(languageDifferences,{kind:'multiple-targets-for-language',source:url,language,targets:distinct(targets)});
  }
  const pairs=new Set();
  for(const [source,map] of maps)for(const targets of map.values())for(const target of targets){
    if(target===source||!maps.has(target))continue;
    const other=maps.get(target);
    // Compare cluster assignments only for explicitly reciprocal observed pages.
    if(![...other.values()].some(urls=>urls.has(source)))continue;
    const [a,b]=[source,target].sort(),pair=keyOf(a,b);
    if(pairs.has(pair))continue;
    pairs.add(pair);
    for(const [language,first] of maps.get(a)){
      const second=maps.get(b).get(language);
      if(first.size!==1||second?.size!==1)continue;
      const x=[...first][0],y=[...second][0];
      if(x!==y)push(languageDifferences,{kind:'reciprocal-cluster-assignment-difference',source:a,target:b,language,sourceAssignment:x,targetAssignment:y});
    }
  }
  return {canonicalPaths,languageDifferences,coverage};
}
