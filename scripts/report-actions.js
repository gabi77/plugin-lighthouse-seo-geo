import {coverageRegistry} from '../packages/core/coverage-registry.js';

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
  }
  return lhr;
}
