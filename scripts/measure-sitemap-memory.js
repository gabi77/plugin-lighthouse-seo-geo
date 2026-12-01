// Mesure du pic de mémoire et du temps CPU de la lecture en flux des sitemaps.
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
// Flux d'environ `bytes` octets : `head`, puis `unit` répété (ASCII), puis `tail`.
function repeated(head, unit, bytes, tail) {
  const block = encoder.encode(unit.repeat(Math.ceil(65536 / unit.length)));
  bytes -= bytes % unit.length; // jamais d'unité coupée : le XML reste valide
  let sent = 0, step = 0;
  return new ReadableStream({pull(controller) {
    sample();
    if (step === 0) { step = 1; return controller.enqueue(encoder.encode(head)); }
    if (sent < bytes) { const part = block.subarray(0, Math.min(block.length, bytes - sent)); sent += part.length; return controller.enqueue(part); }
    controller.enqueue(encoder.encode(tail)); controller.close();
  }});
}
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
  const started = performance.now(), cpu = process.cpuUsage();
  const result = await run();
  clearInterval(timer);
  const ms = Math.round(performance.now() - started), used = process.cpuUsage(cpu);
  console.log(`${label}\n  durée ${ms} ms ; CPU ${Math.round((used.user + used.system) / 1000)} ms ; pic RSS +${mb(peak.rss - base.rss)} (total ${mb(peak.rss)}) ; ` +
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

// Cas adverses (0.7.1) : 50 Mo sans aucune entrée utile pour l'outil.
const head = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
const minimal = await measure('50 Mo d\'entrées minimales (≈ 1,4 million), analyse arrêtée à 50 001', () =>
  fetchSitemap(origin + '/sitemap.xml', origin, async () => new Response(repeated(head, `<url><loc>${origin}/a</loc></url>`, 50 * 1024 * 1024 - 200, '</urlset>')), {pageUrl: page}));
console.log(`  ${minimal.bytes} octets lus, ${minimal.inspection.entryCount} entrées analysées, constats : ${JSON.stringify(minimal.inspection.issueCounts)}`);
for (const [label, open, close] of [['texte', '<url><loc>', '</loc></url></urlset>'], ['commentaire', '<!--', '--></urlset>']]) {
  const giant = await measure(`Nœud géant : ${label} de 50 Mo`, () =>
    fetchSitemap(origin + '/sitemap.xml', origin, async () => new Response(repeated(head + open, 'x', 50 * 1024 * 1024 - 200, close)), {pageUrl: page}));
  console.log(`  ${giant.bytes} octets lus, constat : ${giant.inspection.issues[0]?.code}`);
}
