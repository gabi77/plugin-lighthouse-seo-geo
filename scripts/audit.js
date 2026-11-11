import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import lighthouse from 'lighthouse';
import {launch} from 'chrome-launcher';
import advanced from '../config/advanced.js';
import basic from '../config/basic.js';
import {findingsReport} from './findings.js';
import {siteSummary} from './site-summary.js';
import {crawlSite} from '../packages/core/site-crawl.js';

export async function auditUrl(url, {basicMode = false, output = 'reports', chromeFlags = [], language = 'fr', crawlPages = 0, crawlDepth = 1} = {}) {
  if (!['fr', 'en'].includes(language)) throw new Error('Unsupported language: use fr or en.');
  const target = new URL(url);
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
    throw new Error(language === 'fr' ? 'Fournir une URL HTTP(S) sans identifiants.' : 'Provide an HTTP(S) URL without credentials.');
  }
  const chrome = await launch({chromeFlags: ['--headless=new', ...chromeFlags]});
  try {
    const result = await lighthouse(target.href, {port: chrome.port, locale: language === 'fr' ? 'fr' : 'en-US', output: ['html', 'json'], logLevel: 'error'}, basicMode ? basic : advanced);
    if (!result || result.lhr.runtimeError) throw new Error(result?.lhr.runtimeError?.message || (language === 'fr' ? 'Rapport absent' : 'Missing report'));
    const directory = resolve(output);
    await mkdir(directory, {recursive: true});
    await writeFile(resolve(directory, 'audit.report.html'), result.report[0]);
    await writeFile(resolve(directory, 'audit.report.json'), result.report[1]);
    const findings = findingsReport(result.lhr);
    let siteAudit;
    if (crawlPages > 0) {
      siteAudit = await crawlSite(result.lhr.finalDisplayedUrl, {maxPages: crawlPages, maxDepth: crawlDepth});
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
