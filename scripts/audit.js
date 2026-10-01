import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import lighthouse from 'lighthouse';
import {launch} from 'chrome-launcher';
import advanced from '../config/advanced.js';
import basic from '../config/basic.js';
import {findingsReport} from './findings.js';

export async function auditUrl(url, {basicMode = false, output = 'reports', chromeFlags = [], language = 'fr'} = {}) {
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
    await writeFile(resolve(directory, 'audit.findings.json'), JSON.stringify(findingsReport(result.lhr), null, 2));
    return result;
  } finally {
    await chrome.kill();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const {runCli} = await import('./cli.js');
  process.exitCode = await runCli(process.argv.slice(2), {runAudit: auditUrl});
}
