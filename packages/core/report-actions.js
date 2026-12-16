import {coverageRegistry} from './coverage-registry.js';

const actions = Object.freeze({error:'fix', warning:'review', review:'review', info:'info', unverified:'unverifiable', pass:'pass'});
const precedence = ['fix','review','unverifiable','info','pass'];

export function enrichReportActions(lhr) {
  for (const audit of Object.values(lhr.audits || {})) {
    if (!Object.hasOwn(coverageRegistry, audit.id)) continue;
    const rows = audit.details?.items || [];
    const levels = new Set();
    let externalOnly = false;
    for (const row of rows) {
      // Only stable priority codes are consumed; never parse localized text.
      row.actionLevel = Object.hasOwn(actions, row.priorityCode) ? actions[row.priorityCode] : 'info';
      if (row.coverageReason === 'external-only') {
        row.actionLevel = 'info';
        row.coverage = 'external-only';
        externalOnly = true;
      } else row.coverage = row.actionLevel === 'unverifiable' ? 'partial' : 'observed';
      levels.add(row.actionLevel);
    }
    const mode = audit.scoreDisplayMode;
    audit.coverage = mode === 'error' ? 'unavailable' : mode === 'notApplicable' ? 'notApplicable' :
      levels.has('unverifiable') || externalOnly ? 'partial' : rows.length ? 'observed' : 'unspecified';
    audit.actionLevel = mode === 'error' ? 'unverifiable' : mode === 'notApplicable' ? 'info' :
      mode === 'manual' ? 'review' : audit.score === 0 && ['binary','numeric'].includes(mode) ? 'fix' :
      precedence.find(level => levels.has(level)) ?? 'info';
    audit.relatedNativeAudits = [...coverageRegistry[audit.id].native];
    // Explicit references only: never infer equivalence from localized text.
    for (const row of rows) {
      if (typeof row.relatedAuditId !== 'string' || row.relatedAuditId === audit.id) continue;
      const target = lhr.audits[row.relatedAuditId];
      const available = !!target;
      const evidenceAvailable = available && (target.details?.items || []).some(item =>
        item.directive === row.directive && typeof row.directive === 'string' && !item.relatedAuditId);
      row.evidenceReference = {auditId:row.relatedAuditId, available, evidenceAvailable};
      // Native Lighthouse tables display observation/correction, not arbitrary
      // structured fields. Keep the reference useful without copying evidence.
      if (audit.id === 'geo-bing-grounding-controls' && row.relatedAuditId === 'geo-snippet-controls' &&
          row.directive === 'data-nosnippet' && Number.isSafeInteger(row.elementCount) && row.elementCount >= 0) {
        const fr = String(lhr.configSettings?.locale || 'fr').startsWith('fr');
        row.observation = fr ? `data-nosnippet — éléments détectés : ${row.elementCount}` :
          `data-nosnippet — elements detected: ${row.elementCount}`;
        row.correction = evidenceAvailable ?
          (fr ? 'Consulter les preuves dans geo-snippet-controls ; les extraits ne sont pas répétés ici.' :
            'See evidence in geo-snippet-controls; excerpts are not repeated here.') :
          (fr ? 'Preuves détaillées non disponibles dans ce rapport ; ne pas conclure à leur absence sur la page.' :
            'Detailed evidence unavailable in this report; do not infer absence on the page.');
      }
    }
  }
  return lhr;
}
