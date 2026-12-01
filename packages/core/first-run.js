import robotsParser from 'robots-parser';

const parsedUrlsets = files => (files?.sitemaps || []).filter(file => file.inspection?.kind === 'urlset' && file.inspection.state === 'parsed');
// URL échantillonnées dans les sitemaps lus (inspection.sample) : les entrées ne
// sont plus conservées depuis la lecture en flux.
export function sitemapIndex(files) {
  const urls = new Map();
  for (const file of parsedUrlsets(files)) {
    for (const url of file.inspection.sample || []) {
      if (!url) continue;
      if (!urls.has(url)) urls.set(url,new Set());
      urls.get(url).add(file.url);
    }
  }
  return urls;
}
// Entrées déclarées dans les sitemaps lus (doublons entre fichiers compris).
export const sitemapEntryCount = files => parsedUrlsets(files).reduce((sum, file) => sum + file.inspection.entryCount, 0);
export function validateProfile(profile) {
  if (!Array.isArray(profile) || profile.some(rule => typeof rule?.pathPrefix !== 'string' ||
      !rule.pathPrefix.startsWith('/') || typeof rule.indexable !== 'boolean')) {
    throw new Error('Expected [{pathPrefix:"/products/",indexable:true}]');
  }
  return profile;
}
export function assessPage(page, robots, profile) {
  const rule = profile.find(r => new URL(page.requestedUrl).pathname.startsWith(r.pathPrefix));
  const permitted = url => robots?.isAllowed(url,'Googlebot') ?? null;
  const crawlAllowed = permitted(page.requestedUrl);
  const finalCrawlAllowed = permitted(page.finalUrl);
  const noindex = page.state === 'ok' ? page.blocking.length > 0 : null;
  const codes = [];
  if (page.state !== 'ok') codes.push(page.state === 'error' ? 'http-error' : 'unverified');
  if (page.redirects.length) codes.push('redirect');
  if (crawlAllowed === false || finalCrawlAllowed === false) codes.push('robots-block');
  if (noindex) codes.push('noindex');
  if (page.canonical?.some(url => url !== page.finalUrl)) codes.push('canonical-other');
  const issues = codes.filter(code => code !== 'unverified');
  let intent = 'unspecified';
  if (rule) {
    if (rule.indexable) intent = issues.length ? 'mismatch' :
      (noindex === null || crawlAllowed === null || finalCrawlAllowed === null ? 'unverified' : 'consistent');
    else intent = noindex && finalCrawlAllowed === true && crawlAllowed === true ? 'consistent' :
      (noindex === false && crawlAllowed === true && finalCrawlAllowed === true && !issues.length ? 'mismatch' : 'unverified');
  }
  return {url:page.requestedUrl, finalUrl:page.finalUrl, status:page.status ?? null, state:page.state,
    redirects:page.redirects, canonical:page.canonical || [], directives:page.blocking || [], crawlAllowed,
    finalCrawlAllowed, robotsLine:robots?.getMatchingLineNumber(page.requestedUrl,'Googlebot') ?? null,
    finalRobotsLine:robots?.getMatchingLineNumber(page.finalUrl,'Googlebot') ?? null, noindex, codes, rule:rule || null, intent};
}
export function googlePolicy(robots, start) {
  return ['ok','absent'].includes(robots?.state) ? robotsParser(new URL('/robots.txt',start).href,robots.body || '') : null;
}
export function pageNumber(url) {
  const params = new URL(url).searchParams;
  const n = params.get('p') ?? params.get('page');
  return n === null ? 1 : /^\d+$/.test(n) ? Number(n) : null;
}
export function nextPage(source, target) {
  const a = new URL(source), b = new URL(target);
  if (a.origin !== b.origin || a.pathname !== b.pathname || pageNumber(source) === null ||
      pageNumber(target) !== pageNumber(source) + 1) return false;
  for (const u of [a,b]) { u.searchParams.delete('page'); u.searchParams.delete('p'); u.searchParams.sort(); }
  return a.search === b.search;
}
