import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {helpText} from './cli.js';

const chrome = process.env.CHROME_PATH || 'google-chrome';
const outDir = resolve('docs/screenshots');
const tmpDir = resolve('reports/docs-screenshots');

await mkdir(outDir, {recursive: true});
await mkdir(tmpDir, {recursive: true});

function run(command, args) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, {stdio: 'inherit'});
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolveRun() : reject(new Error(`${command} exited with ${code}`)));
  });
}

function injectedHtml(html, selector, {openDetails = false} = {}) {
  const payload = JSON.stringify({selector, openDetails});
  const injection = `<script>
(() => {
  const cfg = ${payload};
  let attempts = 0;
  const isolate = () => {
    const target = document.querySelector(cfg.selector);
    const ready = target && (target.textContent || '').trim().length > 20;
    if (!ready) {
      if (attempts++ < 60) setTimeout(isolate, 75);
      return;
    }
    if (cfg.openDetails) target.querySelectorAll('details').forEach(node => { node.open = true; });
    setTimeout(() => {
      const clone = target.cloneNode(true);
      document.body.innerHTML = '';
      document.documentElement.style.background = '#fff';
      document.body.style.cssText = 'margin:0;background:#fff;overflow:hidden';
      const frame = document.createElement('main');
      frame.style.cssText = 'box-sizing:border-box;max-width:1180px;margin:18px auto;padding:0 18px;background:#fff';
      frame.appendChild(clone);
      document.body.appendChild(frame);
    }, 350);
  };
  isolate();
})();
</script>`;
  return html.replace('</body>', `${injection}</body>`);
}

async function screenshot(report, name, selector, {openDetails = false, width = 1220, height = 900} = {}) {
  const html = await readFile(report, 'utf8');
  const temp = resolve(tmpDir, `${name}.html`);
  const output = resolve(outDir, `${name}.png`);
  await writeFile(temp, injectedHtml(html, selector, {openDetails}));
  await run(chrome, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--allow-file-access-from-files', `--window-size=${width},${height}`,
    '--virtual-time-budget=2500', `--screenshot=${output}`, pathToFileURL(temp).href,
  ]);
}

function xml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

async function cliSvg(language) {
  const lines = [`$ lighthouse-seo-geo --help --lang ${language}`, '', ...helpText(language).split('\n')];
  const width = 1220;
  const lineHeight = 27;
  const height = 52 + lines.length * lineHeight;
  const text = lines.map((line, index) => `<text x="28" y="${42 + index * lineHeight}" fill="#e6edf3" font-family="ui-monospace,SFMono-Regular,Consolas,Liberation Mono,monospace" font-size="17">${xml(line)}</text>`).join('\n');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="12" fill="#0d1117"/>${text}</svg>`;
  await writeFile(resolve(outDir, `cli-${language}.svg`), svg);
}

const variants = [
  ['fr', 'reports/integration-good-advanced-fr/audit.report.html'],
  ['en', 'reports/integration-good-advanced-en/audit.report.html'],
];

for (const [language, report] of variants) {
  await screenshot(report, `report-overview-${language}`, '.lh-scores-wrapper', {height: 430});
  await screenshot(report, `seo-advanced-${language}`, '#lighthouse-plugin-seo-advanced', {height: 920});
  await screenshot(report, `robots-${language}`, '#geo-robots-access', {openDetails: true, height: 980});
  await screenshot(report, `sitemaps-${language}`, '#seo-sitemap-files', {openDetails: true, height: 980});
  await screenshot(report, `llms-${language}`, '#geo-llms-file', {openDetails: true, height: 600});
  await cliSvg(language);
}

console.log(`Documentation screenshots written to ${outDir}`);
