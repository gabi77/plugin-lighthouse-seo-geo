import {copyFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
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

async function overviewSvg(language, reportJson) {
  const lhr = JSON.parse(await readFile(reportJson, 'utf8'));
  const ids = ['seo', 'lighthouse-plugin-seo-advanced', 'lighthouse-plugin-geo-audit'];
  const categories = ids.map(id => lhr.categories[id]).filter(Boolean);
  const labels = {
    fr: {subtitle: 'Synthèse du rapport d’intégration validé par la CI', footer: 'Scores issus du rapport Lighthouse réel · mode Advanced'},
    en: {subtitle: 'Summary of the CI-validated integration report', footer: 'Scores from the real Lighthouse report · Advanced mode'},
  }[language];
  const width = 1220;
  const height = 390;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const gauge = (category, index) => {
    const score = Math.round((category.score ?? 0) * 100);
    const x = 255 + index * 355;
    const dash = (score / 100) * circumference;
    const color = score >= 90 ? '#0cce6b' : score >= 50 ? '#ffa400' : '#ff4e42';
    return `
      <g transform="translate(${x} 220)">
        <circle r="${radius}" fill="none" stroke="#e8eaed" stroke-width="12"/>
        <circle r="${radius}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}" transform="rotate(-90)"/>
        <text x="0" y="9" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#202124">${score}</text>
        <text x="0" y="105" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="600" fill="#202124">${xml(category.title)}</text>
      </g>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" rx="18" fill="#ffffff"/>
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="17" fill="none" stroke="#dadce0"/>
    <text x="54" y="66" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#202124">Lighthouse SEO &amp; GEO</text>
    <text x="54" y="102" font-family="Arial,sans-serif" font-size="18" fill="#5f6368">${xml(labels.subtitle)}</text>
    <text x="${width - 54}" y="66" text-anchor="end" font-family="Arial,sans-serif" font-size="17" fill="#5f6368">Lighthouse ${xml(lhr.lighthouseVersion || '')}</text>
    ${categories.map(gauge).join('')}
    <line x1="54" y1="342" x2="${width - 54}" y2="342" stroke="#e8eaed"/>
    <text x="54" y="372" font-family="Arial,sans-serif" font-size="16" fill="#5f6368">${xml(labels.footer)}</text>
  </svg>`;
  await writeFile(resolve(outDir, `report-overview-${language}.svg`), svg);
  await rm(resolve(outDir, `report-overview-${language}.png`), {force: true});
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
  ['fr', 'reports/integration-good-advanced-fr/audit.report.html', 'reports/integration-good-advanced-fr/audit.report.json'],
  ['en', 'reports/integration-good-advanced-en/audit.report.html', 'reports/integration-good-advanced-en/audit.report.json'],
];

for (const [language, report, reportJson] of variants) {
  await overviewSvg(language, reportJson);
  await screenshot(report, `seo-advanced-${language}`, '#lighthouse-plugin-seo-advanced', {height: 920});
  await screenshot(report, `geo-category-${language}`, '#lighthouse-plugin-geo-audit', {height: 980});
  await screenshot(report, `robots-${language}`, '#geo-robots-access', {openDetails: true, height: 980});
  await screenshot(report, `sitemaps-${language}`, '#seo-sitemap-files', {openDetails: true, height: 980});
  await screenshot(report, `llms-${language}`, '#geo-llms-file', {openDetails: true, height: 600});
  await screenshot(report, `advanced-evidence-${language}`, '#advanced-evidence-panel', {height: 980});
  await cliSvg(language);
  const profile = language === 'fr' ? 'product' : 'article';
  await copyFile(`reports/timeline-${profile}/audit.geo-timeline.svg`, resolve(outDir, `geo-timeline-${language}.svg`));
}

console.log(`Documentation screenshots written to ${outDir}`);
