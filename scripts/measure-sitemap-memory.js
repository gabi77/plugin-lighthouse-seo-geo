// Mesure du pic de mémoire de la lecture en flux des sitemaps.
// Usage : node --expose-gc scripts/measure-sitemap-memory.js
// Le sitemap synthétique (≈ 50 Mo, 50 000 entrées) est généré à la volée :
// il n'existe jamais en entier en mémoire, ni dans le script ni dans l'outil.
import {fetchSitemap, collectSiteFiles, FILE_LIMITS, GOOGLE_SITEMAP_LIMITS} from '../packages/core/site-files.js';

const origin = 'https://example.com', page = origin + '/page-49999';
const ENTRIES = GOOGLE_SITEMAP_LIMITS.entries;
const pad = 'x'.repeat(940);
const encoder = new TextEncoder();
// Entrée d'environ 1 040 octets : 50 000 entrées ≈ 52 Mo, sous la limite de 52 428 800 octets.
const entry = i => `<url><loc>${origin}/page-${i}?${pad}</loc><lastmod>2026-11-01</lastmod></url>\n`;
// Échantillonnage à chaque morceau lu par l'outil : l'analyse s'exécute en
// microtâches, un setInterval seul ne verrait pas le pic.
let peak = {rss: 0, heapUsed: 0, external: 0};
const sample = () => {
  const m = process.memoryUsage();
  peak = {rss: Math.max(peak.rss, m.rss), heapUsed: Math.max(peak.heapUsed, m.heapUsed), external: Math.max(peak.external, m.external + m.arrayBuffers)};
};
function syntheticSitemap({entries = ENTRIES} = {}) {
  let i = -1;
  return new ReadableStream({
    pull(controller) {
      sample();
      if (i === -1) controller.enqueue(encoder.encode('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'));
      else if (i >= entries) { controller.enqueue(encoder.encode('</urlset>\n')); controller.close(); return; }
      else { let chunk = ''; for (let k = 0; k < 64 && i < entries; k++, i++) chunk += i === entries - 1 ? `<url><loc>${page}</loc></url>\n` : entry(i); controller.enqueue(encoder.encode(chunk)); return; }
      i = 0;
    },
  });
}
// Le gzip (≈ 280 Ko) est précalculé : sa compression ne doit pas être mesurée.
const gzipChunks = [];
for await (const chunk of syntheticSitemap().pipeThrough(new CompressionStream('gzip'))) gzipChunks.push(chunk);
const gzipBytes = Buffer.concat(gzipChunks);
const gzipResponse = () => { let offset = 0; return new Response(new ReadableStream({pull(controller) {
  sample();
  if (offset >= gzipBytes.length) return controller.close();
  controller.enqueue(gzipBytes.subarray(offset, offset += 1024));
}})); };

const mb = bytes => (bytes / 1024 / 1024).toFixed(1) + ' Mo';
async function measure(label, run) {
  globalThis.gc?.();
  const base = process.memoryUsage();
  peak = {rss: base.rss, heapUsed: base.heapUsed, external: base.external + base.arrayBuffers};
  const timer = setInterval(sample, 5);
  const started = performance.now();
  const result = await run();
  clearInterval(timer);
  const ms = Math.round(performance.now() - started);
  console.log(`${label}\n  durée ${ms} ms ; pic RSS +${mb(peak.rss - base.rss)} (total ${mb(peak.rss)}) ; ` +
    `pic tas JS +${mb(peak.heapUsed - base.heapUsed)} ; pic buffers +${mb(peak.external - base.external - base.arrayBuffers)}`);
  return result;
}

const unlimited = {budgetMs: 10 * 60 * 1000};
const one = await measure('1 sitemap non compressé, 50 000 entrées', () =>
  fetchSitemap(origin + '/sitemap.xml', origin, async () => new Response(syntheticSitemap()), {pageUrl: page}));
console.log(`  ${one.bytes} octets lus, ${one.inspection.entryCount} entrées, page trouvée : ${one.inspection.pageListed}, constats : ${JSON.stringify(one.inspection.issueCounts)}`);
const gz = await measure('1 sitemap gzip, 50 000 entrées', () =>
  fetchSitemap(origin + '/sitemap.xml.gz', origin, async () => gzipResponse(), {pageUrl: page}));
console.log(`  ${gz.transferBytes} octets reçus, ${gz.bytes} décompressés, ${gz.inspection.entryCount} entrées`);
const over = await measure('1 sitemap au-delà de 50 Mo (52 000 entrées, ≈ 53 Mo)', () =>
  fetchSitemap(origin + '/sitemap.xml', origin, async () => new Response(syntheticSitemap({entries: 52000})), {pageUrl: page}));
console.log(`  constats : ${JSON.stringify(over.inspection.issueCounts)}, lecture arrêtée à ${over.bytes} octets`);
const children = Array.from({length: 5}, (_, i) => `${origin}/s${i}.xml`);
const index = '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + children.map(u => `<sitemap><loc>${u}</loc></sitemap>`).join('') + '</sitemapindex>';
const fetcher = async url => url.endsWith('/sitemap.xml') ? new Response(index) : url.endsWith('/sitemaps.xml') ? new Response('', {status: 404}) : new Response(syntheticSitemap());
const audits = await measure('3 audits en parallèle × (1 index + 5 sitemaps de 50 Mo), 2 lectures parallèles par audit', () =>
  Promise.all([0, 1, 2].map(() => collectSiteFiles(page, {state: 'absent'}, fetcher, {includeLlms: false, limits: {...FILE_LIMITS, ...unlimited}}))));
console.log(`  fichiers lus par audit : ${audits.map(a => a.sitemaps.filter(s => s.read).length).join(', ')} ; page trouvée : ${audits.every(a => a.page.listedIn.length === 5)}`);
