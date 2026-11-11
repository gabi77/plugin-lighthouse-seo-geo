export function compareSite(previous, current) {
  if (previous?.startUrl !== current.startUrl || !Array.isArray(previous.assessments))
    throw new Error('Baseline requires a 0.4+ audit.site.json with the same start URL.');
  const before = new Map(previous.assessments.map(p => [p.url,p]));
  const now = new Map(current.assessments.map(p => [p.url,p]));
  const changes = [], unverified = [];
  for (const url of new Set([...before.keys(), ...now.keys()])) {
    const a = before.get(url), b = now.get(url);
    if (!a || !b || [a,b].some(p => !['ok','error'].includes(p.state))) { unverified.push(url); continue; }
    for (const key of ['status','finalUrl','canonical','noindex','crawlAllowed','finalCrawlAllowed']) {
      if (a[key] == null || b[key] == null) continue;
      if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) changes.push({url,field:key,before:a[key],after:b[key]});
    }
  }
  return {changes,unverified};
}
