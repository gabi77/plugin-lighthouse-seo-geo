// Keep verification coverage separate from Lighthouse's numeric score.
import {complementaryAudits, nativeAgenticAudits, retiredAudits} from '../packages/core/audit-coverage.js';
import {coverageRegistry, reviewedLighthouseVersion} from '../packages/core/coverage-registry.js';
const nativeAudits = {
  'perf-lcp-scroll-snap':['largest-contentful-paint'],
  'seo-title-details': ['document-title'], 'seo-description-details': ['meta-description'],
  'seo-indexability-details': ['is-crawlable', 'http-status-code'], 'geo-indexability': ['is-crawlable'],
  'seo-canonical-details': ['canonical'], 'seo-canonical-http-consistency': ['canonical'],
  'seo-canonical-placement': ['canonical'], 'seo-language-details': ['html-has-lang', 'html-lang-valid'],
  'seo-hreflang-details': ['hreflang'], 'seo-hreflang-self-reference': ['hreflang'],
  'seo-image-alternatives': ['image-alt'], 'seo-link-details': ['link-text', 'crawlable-anchors'],
  'seo-anchor-specificity': ['link-text'], 'seo-robots-file': ['robots-txt'], 'geo-llms-file': ['llms-txt'],
};
import {webMcpDeclarationDrift} from '../packages/core/webmcp-declaration-drift.js';
import {declarationRoot} from '../packages/core/declaration-root.js';
import {discoverFeeds} from '../packages/core/feed-discovery.js';

export function findingsReport(lhr, artifacts) {
  const getRoot=artifacts?declarationRoot(artifacts):undefined;
  const english = !String(lhr.configSettings?.locale || 'fr').startsWith('fr');
  const audits = Object.values(lhr.audits).filter(a => /^(seo-|geo-|aeo-|perf-)/.test(a.id));
  const status = a => {
    if (a.scoreDisplayMode === 'error') return 'erreur-execution';
    if (a.scoreDisplayMode === 'notApplicable') return 'non-applicable';
    if (a.scoreDisplayMode === 'manual') return 'manuel';
    // Prefer machine-readable coverage; localized text is only a legacy fallback.
    if (a.coverage === 'partial' || a.coverage === 'unavailable') return 'partiel';
    if (a.coverage === undefined && (a.details?.items?.some(i => i.priorityCode === 'unverified' || ['Non vérifié', 'Unverified'].includes(i.priority)) || /non vérifié|partielle|unverified|partial/i.test(a.displayValue || ''))) return 'partiel';
    if (a.scoreDisplayMode === 'informative') return 'informatif';
    return a.score === 1 ? 'conforme-au-controle' : 'anomalie';
  };
  const results = audits.map(a => ({id: a.id, title: a.title, status: status(a), scoreDisplayMode: a.scoreDisplayMode,
    score: ['binary', 'numeric'].includes(a.scoreDisplayMode) ? a.score : null,
    ...(a.actionLevel !== undefined ? {actionLevel: a.actionLevel} : {}),
    ...(a.coverage !== undefined ? {coverage: a.coverage} : {}),
    relatedNativeAudits: (a.relatedNativeAudits || coverageRegistry[a.id]?.native || complementaryAudits[a.id]?.native || nativeAudits[a.id] || []).map(id => ({id, available: !!lhr.audits[id],
      score: lhr.audits[id]?.score ?? null, mode: lhr.audits[id]?.scoreDisplayMode ?? null})),
    ...(Object.hasOwn(coverageRegistry, a.id) ? {coveragePolicy: {
      owner: coverageRegistry[a.id].owner, mode: coverageRegistry[a.id].mode, concept: coverageRegistry[a.id].concept,
      categoryWeight: coverageRegistry[a.id].weight, scope: coverageRegistry[a.id].scope[english ? 'en' : 'fr'],
    }} : {coveragePolicy: {status: Object.hasOwn(retiredAudits, a.id) ? 'retired' : 'unregistered'}}),
    ...(a.id === 'geo-indexability' ? {sourceAudit: 'seo-indexability-details'} : {}),
    explanation: a.description, error: a.errorMessage, warnings: a.warnings || [], findings: a.details?.items || []}));

  const geoGroups = {
    technical: ['geo-indexability', 'geo-snippet-eligibility', 'geo-snippet-controls', 'geo-bing-grounding-controls', 'geo-rendered-content', 'geo-field-timeline', 'geo-google-access-summary'],
    crawlerPolicy: ['geo-robots-access', 'geo-llms-file'],
    entities: ['geo-identity-signals', 'geo-entity-linking', 'geo-author-publisher-consistency', 'geo-date-signals'],
    multimodal: ['geo-multimodal-readiness', 'geo-main-content-readiness'],
    agentic: ['geo-agentic-readiness'],
    manual: ['geo-content-review'],
  };
  const summarizeGeo = ids => {
    const rows = results.filter(a => ids.includes(a.id));
    return {
      checks: rows.length,
      verified: rows.filter(a => !a.sourceAudit && !['partiel', 'manuel', 'erreur-execution', 'non-applicable'].includes(a.status)).length,
      partial: rows.filter(a => a.status === 'partiel').length,
      manual: rows.filter(a => a.status === 'manuel').length,
      anomalies: rows.filter(a => a.status === 'anomalie').length,
      notApplicable: rows.filter(a => a.status === 'non-applicable').length,
      executionErrors: rows.filter(a => a.status === 'erreur-execution').length,
    };
  };
  const geoCoverage = Object.fromEntries(Object.entries(geoGroups).map(([key, ids]) => [key, summarizeGeo(ids)]));
  return {schemaVersion: 1, ...(lhr.seoGeo ? {seoGeo: structuredClone(lhr.seoGeo)} : {}), url: lhr.finalDisplayedUrl, fetchedAt: lhr.fetchTime, lighthouseVersion: lhr.lighthouseVersion,
    language: english ? 'en' : 'fr',
    scope: english ? 'Public indexable page; initial HTML, HTTP and additional collection when enabled. No guarantee of ranking, indexing or AI citation.' : 'Page publique indexable ; HTML initial, HTTP et collecte complémentaire si activée. Aucune garantie de classement, d’indexation ou de citation IA.',
    coverage: results.reduce((counts, a) => ({...counts, [a.status]: (counts[a.status] || 0) + 1}), {}),
    geoCoverage,
    aeoCoverage: summarizeGeo(Object.keys(coverageRegistry).filter(id=>coverageRegistry[id].owner==='aeo')),
    reviewedLighthouseVersion,
    nativeVersionMatchesReview: lhr.lighthouseVersion === reviewedLighthouseVersion,
    // References only: native results remain in audit.report.json, outside custom coverage.
    nativeAgenticReferences: nativeAgenticAudits.map(id => ({id, available: !!lhr.audits[id]})),
    ...(artifacts ? {webMcpObservation: webMcpDeclarationDrift(artifacts,{getRoot}), feedDiscovery: discoverFeeds(artifacts.MainDocumentContent, lhr.finalDisplayedUrl,{getRoot})} : {}),
    ...(lhr.audits['perf-lcp-scroll-snap'] ? {lcp:{
      milliseconds:lhr.audits['largest-contentful-paint']?.numericValue ?? null,
      error:lhr.audits['largest-contentful-paint']?.errorMessage ?? null,
      observation:lhr.audits['perf-lcp-scroll-snap'].displayValue}} : {}),
    truncation: english ? 'Tables are limited to 200 items per audit; see warnings. Conclusions use all analyzed items.' : 'Les tableaux sont limités à 200 éléments par audit ; voir les avertissements. Les conclusions utilisent tous les éléments analysés.',
    audits: results};
}
