import {assembleReport} from './report-assembly.js';
import {createPhaseTiming} from './phase-timing.js';
import {attachReportMetadata} from './report-metadata.js';
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import lighthouse, {generateReport} from 'lighthouse';
import {launch} from 'chrome-launcher';
import {findingsReport} from './findings.js';
import {feedFragment} from './feed-report.js';
import {webMcpFragment} from './webmcp-report.js';
import {timelineSvg, timelineFragment} from './geo-timeline-svg.js';
import {validateProfile} from '../packages/core/first-run.js';
import {advancedEvidenceFragment} from './advanced-evidence-report.js';

export async function auditUrl(url, {basicMode = false, output = 'reports', chromeFlags = [], language = 'fr', crawlPages = 0, crawlDepth = 1, profile, baseline, agentProbes = false, measurePhases = false, onPhase = undefined} = {}) {
  const clock = createPhaseTiming(measurePhases);
  const timing = {mark(name){clock.mark(name);onPhase?.(name);},snapshot:()=>clock.snapshot()};
  if (!['fr', 'en'].includes(language)) throw new Error('Unsupported language: use fr or en.');
  if (basicMode && agentProbes) throw new Error('--agent-probes requires Advanced mode');
  const target = new URL(url);
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
    throw new Error(language === 'fr' ? 'Fournir une URL HTTP(S) sans identifiants.' : 'Provide an HTTP(S) URL without credentials.');
  }
  const rules = profile ? validateProfile(JSON.parse(await readFile(profile,'utf8'))) : [];
  const previous = baseline ? JSON.parse(await readFile(baseline,'utf8')) : null;
  const {default:config}=await (basicMode?import('../config/basic.js'):import('../config/advanced.js'));
  timing.mark('setup');
  const chrome = await launch({chromeFlags: ['--headless=new', ...chromeFlags]});
  timing.mark('chromeLaunch');
  let result;
  try {
    result = await lighthouse(target.href, {port: chrome.port, locale: language === 'fr' ? 'fr' : 'en-US', output: 'json', logLevel: 'error'}, config);
    if (!result || (result.lhr.runtimeError && (basicMode || result.lhr.runtimeError.code !== 'NO_LCP'))) throw new Error(result?.lhr.runtimeError?.message || (language === 'fr' ? 'Rapport absent' : 'Missing report'));
    timing.mark('lighthouse');
  } finally {
    await chrome.kill();
    timing.mark('chromeShutdown');
  }
  {
    attachReportMetadata(result.lhr, basicMode ? 'basic' : 'advanced');
    timing.mark('lhrEnrichment');
    // Request JSON only from Lighthouse; avoid rendering HTML before enrichment.
    // Preserve the public [HTML, JSON] return shape and serialize the enriched LHR.
    result.report = [generateReport(result.lhr, 'html'), JSON.stringify(result.lhr, null, 2)];
    timing.mark('reportGeneration');
    const fragments=[];
    const directory = resolve(output);
    await mkdir(directory, {recursive: true});
    const timeline = result.lhr.audits['geo-field-timeline'];
    const svg = timelineSvg(timeline, language, result.lhr.audits['largest-contentful-paint']);
    const svgPath = resolve(directory, 'audit.geo-timeline.svg');
    if (svg) {
      fragments.push({html:timelineFragment(svg,timeline,language)});
      await writeFile(svgPath, svg);
    } else {
      await rm(svgPath, {force: true});
    }
    timing.mark('timelineExport');
    const findings = findingsReport(result.lhr, result.artifacts || {});
    findings.mode=basicMode?'basic':'advanced';
    findings.robotsEvidenceSource=basicMode?'lighthouse-native':'public-plugin-collection';
    fragments.push({id:'webmcp-observation-panel',html:webMcpFragment(findings.webMcpObservation,language)});
    timing.mark('findingsAndWebMcp');
    if (!basicMode) {
      const [{inspectDeclaredFeeds},{analyzeAdvancedEvidence},{correlatePageDates,contentResourceEvidence}]=await Promise.all([
        import('../packages/core/feed-collection.js'),import('../packages/core/advanced-evidence.js'),import('../packages/core/page-provenance.js')
      ]);
      const collection=result.artifacts?.SeoGeoPage;
      const pageUrl=result.lhr.finalDisplayedUrl;
      findings.feedInspection = await inspectDeclaredFeeds(findings.feedDiscovery, pageUrl);
      timing.mark('feedInspection');
      try {
        findings.advancedEvidence=analyzeAdvancedEvidence(result.artifacts?.MainDocumentContent,pageUrl,collection?.rendered,{artifacts:result.artifacts});
      } catch {
        findings.advancedEvidence={schemaVersion:1,status:'unverified',reason:'local-comparison-failed'};
      }
      findings.advancedEvidence.pageDates=correlatePageDates(pageUrl,findings.advancedEvidence,findings.feedInspection,collection?.files);
      findings.advancedEvidence.resources=contentResourceEvidence(result.lhr,findings.advancedEvidence);
      timing.mark('advancedEvidence');
      if(agentProbes){
        const {inspectAgentProfiles}=await import('../packages/core/agent-profile-probes.js');
        findings.advancedEvidence.agentProfiles=await inspectAgentProfiles(pageUrl,collection?.robots);
        timing.mark('agentProbes');
      }
      fragments.push({id:'advanced-evidence-panel',html:advancedEvidenceFragment(findings.advancedEvidence,language)});
    }
    fragments.push({id:'feed-observation-panel',html:feedFragment(findings.feedDiscovery,findings.feedInspection,language)});
    result.report[0]=assembleReport(result.report[0],fragments);
    await writeFile(resolve(directory, 'audit.report.html'), result.report[0]);
    await writeFile(resolve(directory, 'audit.report.json'), result.report[1]);
    timing.mark('reportExport');
    let siteAudit;
    if (crawlPages > 0 || profile || baseline) {
      const [{crawlSite},{compareFeedCoverage},{siteSummary}]=await Promise.all([import('../packages/core/site-crawl.js'),import('../packages/core/feed-coherence.js'),import('./site-summary.js')]);
      const collection = result.artifacts?.SeoGeoPage;
      siteAudit = await crawlSite(result.lhr.finalDisplayedUrl, {maxPages: crawlPages || 1, maxDepth: crawlDepth, profile:rules, files:collection?.files, robots:collection?.robots});
      siteAudit.feedCoverage=compareFeedCoverage(findings.feedInspection,siteAudit,collection?.files);
      if (previous) {const {compareSite}=await import('./site-comparison.js');siteAudit.comparison=compareSite(previous,siteAudit);}
      const drift = result.lhr.audits['seo-rendered-metadata-drift']?.details?.items;
      const canonical = drift?.find(row => row.element === 'canonical');
      if (canonical) siteAudit.entryCanonical = {url: result.lhr.finalDisplayedUrl, observation: canonical.observation};
      findings.siteCoverage = siteAudit.summary;
      await writeFile(resolve(directory, 'audit.site.html'), siteSummary(siteAudit, language));
      await writeFile(resolve(directory, 'audit.site.json'), JSON.stringify(siteAudit, null, 2));
    }
    if(siteAudit)timing.mark('siteAudit');
    await writeFile(resolve(directory, 'audit.findings.json'), JSON.stringify(findings, null, 2));
    timing.mark('findingsExport');
    if(siteAudit)result={...result,siteAudit};
  }
  if(measurePhases)result.phaseTiming=timing.snapshot();
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const {runCli} = await import('./cli.js');
  process.exitCode = await runCli(process.argv.slice(2), {runAudit: auditUrl});
}
