import {retiredAuditMigration} from './retired-audit-migration.js';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {auditUrl} from './audit.js';
import {pluginVersion, schemaVersion} from './report-metadata.js';
import {defaultConfig} from 'lighthouse';
import {initializeConfig} from 'lighthouse/core/config/config.js';
import {coverageRegistry,categoryOwners} from '../packages/core/coverage-registry.js';
import basicConfig from '../config/basic.js';
import advancedConfig from '../config/advanced.js';
// Lighthouse 13.8 ReportScoring excludes these modes from the category average.
const effectiveWeight=(audit,weight)=>['notApplicable','informative','manual'].includes(audit.scoreDisplayMode)?0:weight;

const good = (await readFile(new URL('../test/fixtures/good.html', import.meta.url),'utf8')).replace('</main>', '<section>\n<h2>Package integration question?</h2>\n<p>Package integration answer.</p>\n</section><span data-nosnippet>Snippet evidence fixture</span></main>');
const bad = await readFile(new URL('../test/fixtures/bad.html', import.meta.url));
const scrollFixture = await readFile(new URL('../test/fixtures/early-scroll.html',import.meta.url));
const timelineFixtures = new Map();
let replayRequests = 0;
for (const profile of ['product', 'article']) {
  timelineFixtures.set('/timeline-' + profile, await readFile(new URL('../test/fixtures/timeline-' + profile + '.html', import.meta.url)));
}
// Chrome versions differ on whether a painted SVG shape yields a measurable LCP.
timelineFixtures.set('/timeline-no-lcp', '<!doctype html><title>Vector</title><main><svg width="180" height="100"><circle cx="50" cy="50" r="40" fill="teal"/></svg></main>');
// Record which document actually had plugin code installed before first paint.
const probe = `<script>performance.mark(window.__lhGeoReadFields || window.__lhSeoGeoReadTimeline
  ? 'plugin-observers-present' : 'clean-navigation');</script>`;
timelineFixtures.set('/timeline-product', timelineFixtures.get('/timeline-product').toString().replace('<main>', probe + '<main>'));
let rateLimited = false;
let diagnosticRetries = 0;
const server = createServer((req, res) => {
  // Only count document navigations; native audits can make additional requests.
  // Fail every subsequent navigation, not just one transient request.
  if (req.url === '/failed-replay' && req.headers['sec-fetch-dest'] === 'document' &&
      req.headers['sec-fetch-mode'] === 'navigate' && ++replayRequests >= 2) {
    res.writeHead(503); res.end(); return;
  }
  if (rateLimited && ['/robots.txt','/llms.txt'].includes(req.url)) {
    if (req.headers['user-agent']?.includes('robots-diagnostic')) diagnosticRetries++;
    res.writeHead(429); res.end(); return;
  }
  if (req.url === '/robots.txt') {
    res.writeHead(200, {'content-type': 'text/plain'});
    res.end('License: https://example.org/license\nUser-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /');
  } else if (req.url === '/sitemap.xml') {
    res.writeHead(200, {'content-type': 'application/xml'});
    res.end(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>http://${req.headers.host}/good</loc><lastmod>2026-09-30</lastmod></url></urlset>`);
  } else if (req.url === '/sitemaps.xml' || req.url === '/llms.txt') {
    res.writeHead(404); res.end();
  } else {
    res.writeHead(200, {'content-type': 'text/html', ...(req.url === '/bad' ? {'X-Robots-Tag': 'noindex'} : {})});
    res.end(timelineFixtures.get(req.url) ?? (req.url === '/early-scroll' ? scrollFixture : req.url === '/bad' ? bad : good));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`;
try {
  // Resolve the independent native-only baseline using Lighthouse's navigation
  // filters, not the observed LHR (which could conceal a missing audit).
  const nativeBaselines=new Map();
  for(const basicMode of [true,false]){
    const onlyCategories=['seo','accessibility','agentic-browsing',...(!basicMode?['performance']:[])];
    const {resolvedConfig}=await initializeConfig('navigation',undefined,{onlyCategories});
    nativeBaselines.set(basicMode,resolvedConfig.categories);
  }
  for (const [page, basicMode, language] of [['good', false, 'fr'], ['bad', false, 'fr'], ['good', true, 'fr'], ['good', false, 'en'], ['bad', false, 'en'], ['good', true, 'en']]) {
    const {lhr, report, phaseTiming} = await auditUrl(`${url}/${page}`, {basicMode, language, measurePhases:true, output: `reports/integration-${page}-${basicMode ? 'basic' : 'advanced'}-${language}`,
      chromeFlags: process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []});
    assert.equal(phaseTiming.schemaVersion,1);
    assert.ok(phaseTiming.totalMs>0);
    assert.ok(phaseTiming.phases.every(p=>Number.isFinite(p.elapsedMs)&&p.elapsedMs>=0));
    const names=phaseTiming.phases.map(p=>p.name);
    assert.deepEqual(names,['setup','chromeLaunch','lighthouse','chromeShutdown','lhrEnrichment','reportGeneration','timelineExport','findingsAndWebMcp',...(!basicMode?['feedInspection','advancedEvidence']:[]),'reportExport','findingsExport']);
    assert.ok(Math.abs(phaseTiming.totalMs-phaseTiming.phases.reduce((sum,p)=>sum+p.elapsedMs,0))<0.001);
    const metadata = {pluginVersion, schemaVersion, mode: basicMode ? 'basic' : 'advanced', retiredAudits: retiredAuditMigration(lhr)};
    assert.deepEqual(lhr.seoGeo, metadata);
    const exported = JSON.parse(await readFile(`reports/integration-${page}-${basicMode ? 'basic' : 'advanced'}-${language}/audit.report.json`, 'utf8'));
    assert.deepEqual(exported.seoGeo, metadata);
    assert.ok(Array.isArray(report));
    assert.equal(report.length, 2);
    assert.deepEqual(JSON.parse(report[1]), exported);
    assert.deepEqual(exported, JSON.parse(JSON.stringify(lhr)));
    assert.equal(exported.categories['lighthouse-plugin-aeo-audit'].score, null);
    const html = await readFile(`reports/integration-${page}-${basicMode ? 'basic' : 'advanced'}-${language}/audit.report.html`, 'utf8');
    assert.equal(report[0], html);
    assert.match(html, /"seoGeo"\s*:\s*\{/);
    assert.match(html, /"schemaVersion"\s*:\s*"3\.2\.0"/);
    assert.ok(lhr.categories['lighthouse-plugin-seo-advanced']);
    assert.ok(lhr.categories['lighthouse-plugin-geo-audit']);
    assert.ok(lhr.categories['lighthouse-plugin-aeo-audit']);
    assert.equal(lhr.categories['lighthouse-plugin-aeo-audit'].score, null);
    assert.ok(lhr.categories['lighthouse-plugin-aeo-audit'].auditRefs.every(r=>r.weight===0));
    for (const id of ['aeo-question-sections','aeo-faq-consistency','aeo-qa-consistency']) assert.ok(lhr.audits[id]);
    assert.equal(lhr.categories['lighthouse-plugin-geo-audit'].score, 1);
    const custom = Object.values(lhr.audits).filter(a => /^(seo-|geo-|aeo-|perf-)/.test(a.id));
    assert.equal(custom.length, basicMode ? 35 : 40);
    const expectedIds=Object.entries(coverageRegistry).filter(([,policy])=>!basicMode||policy.mode==='basic').map(([id])=>id).sort();
    assert.deepEqual(custom.map(a=>a.id).sort(),expectedIds);
    for(const id of expectedIds){
      const policy=coverageRegistry[id];
      const owners=Object.entries(lhr.categories).filter(([,cat])=>cat.auditRefs.some(ref=>ref.id===id));
      assert.equal(owners.length,1,id);
      assert.equal(owners[0][0],categoryOwners[policy.owner],id);
      const configured=(basicMode?basicConfig:advancedConfig).categories[categoryOwners[policy.owner]].auditRefs.find(ref=>ref.id===id);
      assert.equal(configured.weight,policy.weight,id);
      assert.equal(owners[0][1].auditRefs.find(ref=>ref.id===id).weight,effectiveWeight(lhr.audits[id],policy.weight),id);
    }
    for(const [id,category] of Object.entries(nativeBaselines.get(basicMode))){
      assert.ok(lhr.categories[id],id);
      for(const ref of category.auditRefs)assert.ok(lhr.audits[ref.id], 'Missing native audit: '+ref.id);
      const nativeRefs=category.auditRefs.map(({id,weight})=>[id,effectiveWeight(lhr.audits[id],weight)]);
      const actualRefs=lhr.categories[id].auditRefs.filter(ref=>!Object.hasOwn(coverageRegistry,ref.id)).map(({id,weight})=>[id,weight]);
      assert.deepEqual(actualRefs,nativeRefs,id);
    }
    if(page==='good'){
      const question=lhr.audits['aeo-question-sections'].details.items.find(row=>row.question==='Package integration question?');
      assert.ok(question,'Missing structured AEO question');
      assert.equal(question.answer,'Package integration answer.');
      assert.equal(question.line,good.slice(0,good.indexOf('<h2>Package integration question?')).split('\n').length);
      assert.match(question.selector,/section:nth-of-type\(\d+\) > h2:nth-of-type\(1\)$/);
      assert.equal(question.sourceType,'HTML');
      assert.equal(question.matchType,'candidate');
      const source=lhr.audits['geo-snippet-controls'].details.items.find(row=>row.directive==='data-nosnippet');
      const reference=lhr.audits['geo-bing-grounding-controls'].details.items.find(row=>row.relatedAuditId==='geo-snippet-controls');
      assert.equal(source.textExcerpt,'Snippet evidence fixture');
      assert.equal(reference.elementCount,1);
      assert.deepEqual(reference.evidenceReference,{auditId:'geo-snippet-controls',available:true,evidenceAvailable:true});
      assert.match(reference.correction,/geo-snippet-controls/);
      assert.equal(reference.textExcerpt,undefined);
    }
    assert.ok(lhr.categories['agentic-browsing']);
    assert.ok(lhr.categories.accessibility);
    for (const id of ['webmcp-registered-tools', 'webmcp-form-coverage', 'webmcp-schema-validity', 'llms-txt', 'ard-schema']) assert.ok(lhr.audits[id], id);
    const normalized = JSON.parse(await readFile(`reports/integration-${page}-${basicMode ? 'basic' : 'advanced'}-${language}/audit.findings.json`, 'utf8'));
    assert.equal(normalized.audits.length, custom.length);
    assert.deepEqual(normalized.seoGeo, exported.seoGeo);
    for (const audit of normalized.audits) {
      const original = exported.audits[audit.id];
      assert.equal(audit.actionLevel, original.actionLevel, audit.id);
      assert.equal(audit.coverage, original.coverage, audit.id);
      assert.deepEqual(audit.findings, original.details?.items || [], audit.id);
      assert.deepEqual(audit.relatedNativeAudits.map(r => r.id), original.relatedNativeAudits, audit.id);
    }
    const executionErrors = normalized.audits.filter(a => a.status === 'erreur-execution');
    assert.equal(executionErrors.length, 0, executionErrors.map(a => `${a.id}: ${a.error || 'unknown error'}`).join('\n'));
    for (const audit of custom) assert.notEqual(audit.scoreDisplayMode, 'error', `${audit.id}: ${audit.errorMessage}`);
    assert.equal(lhr.audits['seo-title-details'].score, page === 'good' ? 1 : null);
    assert.equal(lhr.audits['seo-indexability-details'].score, null);
    if (page === 'bad') assert.equal(lhr.audits['is-crawlable'].score, 0);
    assert.equal(lhr.audits['seo-jsonld-syntax'].score, page === 'good' ? 1 : 0);
    const evidence = lhr.audits['seo-title-details'].details.items[0];
    assert.ok(evidence.priorityLabel.includes(evidence.priority));
    assert.ok(evidence.reference.url.startsWith('https://developers.google.com/'));
    assert.ok(evidence.expected);
    assert.ok(evidence.basis);
    assert.match(lhr.audits['seo-title-details'].title, language === 'fr' ? /titre HTML/ : /HTML title/);
    assert.equal(lhr.audits['seo-title-details'].details.headings[0].label, language === 'fr' ? 'Priorité' : 'Priority');
    assert.equal(lhr.categories['lighthouse-plugin-seo-advanced'].title, language === 'fr' ? 'SEO avancé' : 'Advanced SEO');
    assert.equal(normalized.language, language);
    {
      assert.equal(lhr.audits['geo-llms-file'].scoreDisplayMode, 'informative');
      assert.match(lhr.audits['geo-llms-file'].details.items[0].observation, language === 'fr' ? /facultatif/ : /optional/);
      if (!basicMode) assert.ok(lhr.audits['seo-sitemap-files'].details.items.some(i => i.observation.includes('urlset')));
      const rows = lhr.audits['geo-robots-access'].details.items;
      assert.match(rows.find(r => r.element.includes('OAI-SearchBot')).observation, language === 'fr' ? /Autorisé/ : /Allowed/);
      assert.match(rows.find(r => r.element.includes('GPTBot')).observation, language === 'fr' ? /Interdit/ : /Disallowed/);
      if (!basicMode && page === 'bad') assert.match(lhr.audits['geo-rendered-content'].details.items[1].observation, /contenu essentiel/);
      if (!basicMode) assert.ok(lhr.audits['seo-rendered-metadata-drift'].details.items.length >= 6);
      assert.ok(lhr.audits['geo-google-access-summary'].details.items.some(i => i.coverageReason === 'external-only' && i.actionLevel === 'info'));
      assert.equal(lhr.audits['geo-google-access-summary'].coverage, 'partial');
    }
    console.log(`OK : ${page}, ${basicMode ? 'plugins seuls' : 'collecte avancée'}, ${custom.length} audits`);
  }
  const timeline = await auditUrl(url+'/early-scroll', {output:'reports/integration-scroll',
    chromeFlags:process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []});
  const snap = timeline.artifacts.TimelineDiagnostic.lcp;
  assert.equal(snap.firstMandatory.element, 'div#carousel');
  assert.equal(snap.firstMandatory.offscreen, true);
  assert.ok(snap.firstCandidate === null || snap.firstMandatory.time < snap.firstCandidate);
  console.log('OK: mandatory offscreen scroll captured before first candidate');
  for (const [profile, language] of [['product','fr'], ['article','en']]) {
    const output = 'reports/timeline-' + profile;
    const {lhr, artifacts} = await auditUrl(url + '/timeline-' + profile, {language, output,
      chromeFlags: process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []});
    const rendered = artifacts.SeoGeoPage.rendered;
    assert.equal(rendered.jsonldCount, 1);
    assert.equal(rendered.evidence.jsonld.length, 1);
    assert.equal(rendered.evidence.jsonldLimited, false);
    assert.deepEqual(rendered.visibleOffers, []);
    const rows = lhr.audits['geo-field-timeline'].details.items;
    const find = (kind, field) => rows.find(row => row.kind === kind && row.field === field);
    assert.equal(rows[0].profile, profile);
    if (profile === 'product') {
      const native = lhr.audits['largest-contentful-paint'];
      assert.ok(native.numericValue > 0);
      assert.ok(lhr.categories.performance.score > 0);
      const scored = refs => refs.filter(ref => ref.weight > 0).map(({id, weight}) => [id, weight]);
      assert.deepEqual(scored(lhr.categories.performance.auditRefs), scored(defaultConfig.categories.performance.auditRefs));
      const trace = artifacts.Trace.traceEvents;
      assert.ok(trace.some(event => event.name === 'clean-navigation'));
      assert.ok(!trace.some(event => event.name === 'plugin-observers-present'));
      const svg = await readFile(output + '/audit.geo-timeline.svg', 'utf8');
      assert.equal(lhr.audits['geo-field-timeline'].displayValue, 'Produit · 2/4 champs visibles');
      assert.ok(svg.includes('Non observés pendant la collecte · Devise, Disponibilité'));
      assert.ok(svg.includes('LCP Lighthouse (1ᵉʳ passage) · ' + Math.round(native.numericValue).toLocaleString('fr-FR') + ' ms'));
      assert.equal(find('json', 'price').value, '89');
      assert.ok(find('dom', 'price').time >= 650);
      assert.equal(find('dom', 'price').proof, '#product-price');
      assert.ok(find('missing', 'stock'));
    } else {
      assert.equal(lhr.audits['geo-field-timeline'].displayValue, 'Article · 4/4 visible fields');
      assert.equal(find('dom', 'author').value, 'Alex Reed');
      assert.ok(find('html', 'intro'));
      assert.equal(find('json', 'date').value, '2026-11-12');
    }
    assert.ok((await readFile(output + '/audit.geo-timeline.svg', 'utf8')).startsWith('<svg'));
    console.log('OK: GEO timeline · ' + profile + ' · ' + language);
  }
  const noLcpDir = 'reports/timeline-no-lcp';
  const noLcp = await auditUrl(url + '/timeline-no-lcp', {output: noLcpDir,
    chromeFlags: process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []});
  const nativeLcp = noLcp.lhr.audits['largest-contentful-paint'];
  const svg = await readFile(noLcpDir + '/audit.geo-timeline.svg', 'utf8');
  assert.equal(svg.includes('LCP non mesuré'), !Number.isFinite(nativeLcp.numericValue));
  const rows = noLcp.lhr.audits['geo-field-timeline'].details.items;
  const observed = noLcp.artifacts.TimelineDiagnostic.lcp;
  if (observed.supported) {
    const marker = Number.isFinite(observed.lastCandidate) ? 'lcp' : 'noLcp';
    assert.ok(rows.some(row => row.kind === marker));
  }
  assert.ok(rows.some(row => row.kind === 'end' && Number.isFinite(row.time)));
  console.log('OK: SVG reflects native LCP availability independently of observed candidates');
  const failed = await auditUrl(url + '/failed-replay', {output: 'reports/failed-replay',
    chromeFlags: process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []});
  assert.ok(failed.lhr.audits['largest-contentful-paint'].numericValue > 0);
  assert.equal(failed.lhr.audits['geo-field-timeline'].displayValue, 'Collecte indisponible');
  assert.equal(failed.lhr.audits['perf-lcp-scroll-snap'].displayValue, 'Observation indisponible');
  rateLimited = true;
  for (const language of ['fr','en']) {
    const {lhr} = await auditUrl(url+'/good', {language,output:'reports/integration-429-'+language,
      chromeFlags:process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []});
    assert.equal(lhr.lighthouseVersion,'13.8.0');
    assert.equal(lhr.audits['robots-txt'].score,0);
    for (const id of ['seo-robots-file','geo-llms-file']) {
      const row = lhr.audits[id].details.items[0];
      assert.equal(row.priorityCode,'unverified');
      assert.match(row.observation,language === 'fr' ? /Collecte limitée.*429/ : /rate-limited.*429/);
    }
    assert.ok(lhr.audits['geo-robots-access'].details.items.every(row => row.priorityCode === 'unverified'));
  }
  assert.equal(diagnosticRetries,0);
  console.log('OK: HTTP 429 preserved in FR/EN without a second robots probe');
} finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
