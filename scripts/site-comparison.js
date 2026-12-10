export function compareSite(previous, current) {
  if (!previous || !current || previous.startUrl !== current.startUrl || !Array.isArray(previous.assessments) || !Array.isArray(current.assessments) || previous.assessments.some(p=>!p || typeof p.url!=='string') || current.assessments.some(p=>!p || typeof p.url!=='string'))
    throw new Error('Baseline requires a 0.4+ audit.site.json with the same start URL.');
  const before = new Map(previous.assessments.map(p => [p.url,p]));
  const now = new Map(current.assessments.map(p => [p.url,p]));
  const changes = [], unverified = [];
  for (const url of new Set([...before.keys(), ...now.keys()])) {
    const a = before.get(url), b = now.get(url);
    if (!a || !b || [a,b].some(p => !['ok','error'].includes(p.state))) { unverified.push(url); continue; }
    for (const key of ['status','finalUrl','canonical','noindex','crawlAllowed','finalCrawlAllowed']) {
      if (a[key] == null || b[key] == null) continue;
      if (JSON.stringify(key==='canonical'&&Array.isArray(a[key])?[...new Set(a[key])].sort():a[key]) !== JSON.stringify(key==='canonical'&&Array.isArray(b[key])?[...new Set(b[key])].sort():b[key])) changes.push({url,field:key,before:a[key],after:b[key]});
    }
  }
  // Compare only successful HTML observations for metadata; legacy reports may lack them.
  const oldPages=new Map((Array.isArray(previous.pages)?previous.pages:[]).filter(p=>p&&typeof p.url==='string').map(p=>[p.url,p]));
  const newPages=new Map((Array.isArray(current.pages)?current.pages:[]).filter(p=>p&&typeof p.url==='string').map(p=>[p.url,p]));
  const metadataUnverified=[];
  const normalized=(key,value)=>key==='hreflang'?Array.isArray(value)?[...new Set(value.map(x=>JSON.stringify([String(x.language).trim().toLowerCase(),x.url])))].sort():null:value;
  for(const url of new Set([...oldPages.keys(),...newPages.keys()])){
    const a=oldPages.get(url),b=newPages.get(url);
    if(a?.state!=='ok'||b?.state!=='ok'||a.finalUrl!==b.finalUrl){metadataUnverified.push(url);continue;}
    for(const field of ['title','description','hreflang']){
      const x=normalized(field,a[field]),y=normalized(field,b[field]);
      if(x==null||y==null)continue;
      if(JSON.stringify(x)!==JSON.stringify(y))changes.push({url,field,before:a[field],after:b[field]});
    }
  }
  return {changes,unverified,metadataUnverified,metadataComparisonAvailable:Array.isArray(previous.pages)&&Array.isArray(current.pages)};
}
