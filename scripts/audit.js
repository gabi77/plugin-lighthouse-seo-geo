import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import lighthouse from 'lighthouse';
import {launch} from 'chrome-launcher';
import advanced from '../config/advanced.js';
import basic from '../config/basic.js';
import {findingsReport} from './findings.js';

export async function auditUrl(url, {basicMode = false, output = 'reports', chromeFlags = []} = {}) {
  const target = new URL(url);
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
    throw new Error('Fournir une URL HTTP(S) sans identifiants.');
  }
  const chrome = await launch({chromeFlags: ['--headless=new', ...chromeFlags]});
  try {
    const result = await lighthouse(target.href, {port: chrome.port, output: ['html', 'json'], logLevel: 'error'}, basicMode ? basic : advanced);
    if (!result || result.lhr.runtimeError) throw new Error(result?.lhr.runtimeError?.message || 'Rapport absent');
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
  const [url, ...args] = process.argv.slice(2);
  const outputIndex = args.indexOf('--output');
  const known = args.filter((_, i) => i !== outputIndex + 1 || outputIndex === -1);
  if (!url || known.some(a => !['--basic', '--output', '--no-sandbox'].includes(a)) || (outputIndex >= 0 && !args[outputIndex + 1])) {
    console.error('Usage : npm run audit -- https://example.com [--basic] [--output reports/site] [--no-sandbox]');
    process.exitCode = 1;
  } else {
    try {
      const output = outputIndex >= 0 ? args[outputIndex + 1] : 'reports';
      const result = await auditUrl(url, {basicMode: args.includes('--basic'), output,
        chromeFlags: args.includes('--no-sandbox') ? ['--no-sandbox'] : []});
      const errors = Object.values(result.lhr.audits).filter(a => a.scoreDisplayMode === 'error');
      console.log(`Rapports HTML et JSON : ${resolve(output)}`);
      if (errors.length) {
        console.error(`${errors.length} audit(s) en erreur : ${errors.map(e => e.id).join(', ')}`);
        process.exitCode = 2;
      }
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
