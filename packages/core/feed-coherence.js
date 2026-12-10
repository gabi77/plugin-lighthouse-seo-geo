import {sitemapIndex} from './first-run.js';

// Compare only collected URL samples; absence from either sample is never a site-wide verdict.
export function compareFeedCoverage(inspection,site,files){
  const report={status:'unverified',sampledLinks:0,sitemapSampleMatches:0,crawlMatches:0,externalLinks:0,rows:[],feedSamplesLimited:false,sitemapSampleAvailable:false};
  if(!Array.isArray(inspection?.results)||!Array.isArray(site?.pages))return report;
  const listed=sitemapIndex(files);
  report.sitemapSampleAvailable=listed.size>0;
  const byUrl=new Map();
  for(const p of site.pages){
    if(p.url)byUrl.set(p.url,p);
    if(p.finalUrl&&p.state==='ok'&&!byUrl.has(p.finalUrl))byUrl.set(p.finalUrl,p);
  }
  const sources=new Map();
  let inspected=0;
  for(const result of inspection.results){
    if(result.inspection?.status!=='inspected'||!Array.isArray(result.inspection.linkSample))continue;
    inspected++;
    if(result.inspection.linkSampleLimited)report.feedSamplesLimited=true;
    for(const url of result.inspection.linkSample){
      if(!sources.has(url))sources.set(url,new Set());
      sources.get(url).add(result.url);
    }
  }
  if(!inspected)return report;
  for(const [url,feeds] of sources){
    let sameOrigin=false;try{sameOrigin=new URL(url).origin===site.origin;}catch{}
    const sitemap=listed.get(url),page=sameOrigin?byUrl.get(url):null;
    report.sampledLinks++;
    if(!sameOrigin)report.externalLinks++;
    if(sitemap?.size)report.sitemapSampleMatches++;
    if(page)report.crawlMatches++;
    report.rows.push({url,feeds:[...feeds],sameOrigin,
      sitemapEvidence:sitemap?.size?'observed-in-sample':'unverified',sitemaps:sitemap?[...sitemap]:[],
      crawlEvidence:page?.state||'unverified',httpStatus:page?.status??null,finalUrl:page?.finalUrl??null,
      canonical:page?.state==='ok'?page.canonical:null});
  }
  report.status=inspection.status==='partial'||report.feedSamplesLimited?'partial':'compared';
  return report;
}
