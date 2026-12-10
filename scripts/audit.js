import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import lighthouse from 'lighthouse';
import {launch} from 'chrome-launcher';
import advanced from '../config/advanced.js';
import basic from '../config/basic.js';
import {findingsReport} from './findings.js';
import {inspectDeclaredFeeds} from '../packages/core/feed-collection.js';
import {embedFeedReport} from './feed-report.js';
import {embedWebMcpObservation} from './webmcp-report.js';
import {timelineSvg, embedTimeline} from './geo-timeline-svg.js';
import {siteSummary} from './site-summary.js';
import {validateProfile} from '../packages/core/first-run.js';
import {compareSite} from './site-comparison.js';
import {compareFeedCoverage} from '../packages/core/feed-coherence.js';
import {crawlSite} from '../packages/core/site-crawl.js';

export async function auditUrl(url, {basicMode = false, output = 'reports', chromeFlags = [], language = 'fr', crawlPages = 0, crawlDepth = 1, profile, baseline} = {}) {
  if (!['fr', 'en'].includes(language)) throw new Error('Unsupported language: use fr or en.');
  const target = new URL(url);
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
    throw new Error(language === 'fr' ? 'Fournir une URL HTTP(S) sans identifiants.' : 'Provide an HTTP(S) URL without credentials.');
  }
  const rules = profile ? validateProfile(JSON.parse(await readFile(profile,'utf8'))) : [];
  const previous = baseline ? JSON.parse(await readFile(baseline,'utf8')) : null;
  const chrome = await launch({chromeFlags: ['--headless=new', ...chromeFlags]});
  try {
    const result = await lighthouse(target.href, {port: chrome.port, locale: language === 'fr' ? 'fr' : 'en-US', output: ['html', 'json'], logLevel: 'error'}, basicMode ? basic : advanced);
    if (!result || (result.lhr.runtimeError && (basicMode || result.lhr.runtimeError.code !== 'NO_LCP'))) throw new Error(result?.lhr.runtimeError?.message || (language === 'fr' ? 'Rapport absent' : 'Missing report'));
    const directory = resolve(output);
    await mkdir(directory, {recursive: true});
    const timeline = result.lhr.audits['geo-field-timeline'];
    const svg = timelineSvg(timeline, language, result.lhr.audits['largest-contentful-paint']);
    const svgPath = resolve(directory, 'audit.geo-timeline.svg');
    if (svg) {
      result.report[0] = embedTimeline(result.report[0], svg, timeline, language);
      await writeFile(svgPath, svg);
    } else {
      await rm(svgPath, {force: true});
    }
    const findings = findingsReport(result.lhr, result.artifacts || {});
    result.report[0] = embedWebMcpObservation(result.report[0], findings.webMcpObservation, language);
    if (!basicMode) findings.feedInspection = await inspectDeclaredFeeds(findings.feedDiscovery, result.lhr.finalDisplayedUrl);
    result.report[0] = embedFeedReport(result.report[0], findings.feedDiscovery, findings.feedInspection, language);
    await writeFile(resolve(directory, 'audit.report.html'), result.report[0]);
    await writeFile(resolve(directory, 'audit.report.json'), result.report[1]);
    let siteAudit;
    if (crawlPages > 0 || profile || baseline) {
      const collection = result.artifacts?.SeoGeoPage;
      siteAudit = await crawlSite(result.lhr.finalDisplayedUrl, {maxPages: crawlPages || 1, maxDepth: crawlDepth, profile:rules, files:collection?.files, robots:collection?.robots});
      siteAudit.feedCoverage=compareFeedCoverage(findings.feedInspection,siteAudit,collection?.files);
      if (previous) siteAudit.comparison = compareSite(previous,siteAudit);
      const drift = result.lhr.audits['seo-rendered-metadata-drift']?.details?.items;
      const canonical = drift?.find(row => row.element === 'canonical');
      if (canonical) siteAudit.entryCanonical = {url: result.lhr.finalDisplayedUrl, observation: canonical.observation};
      findings.siteCoverage = siteAudit.summary;
      await writeFile(resolve(directory, 'audit.site.html'), siteSummary(siteAudit, language));
      await writeFile(resolve(directory, 'audit.site.json'), JSON.stringify(siteAudit, null, 2));
    }
    await writeFile(resolve(directory, 'audit.findings.json'), JSON.stringify(findings, null, 2));
    return siteAudit ? {...result, siteAudit} : result;
  } finally {
    await chrome.kill();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const {runCli} = await import('./cli.js');
  process.exitCode = await runCli(process.argv.slice(2), {runAudit: auditUrl});
}
