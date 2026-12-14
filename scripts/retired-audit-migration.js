import {retiredAudits} from '../packages/core/audit-coverage.js';

// Compatibility metadata only: do not register or score retired audits.
export function retiredAuditMigration(lhr) {
  return Object.fromEntries(Object.entries(retiredAudits).map(([id, policy]) => [id, {
    status: 'deprecated',
    score: null,
    scoreDisplayMode: 'notApplicable',
    replacementAuditIds: [...new Set([...(policy.replacement ? [policy.replacement] : []), ...policy.native])],
    availableReplacementAuditIds: [...new Set([...(policy.replacement ? [policy.replacement] : []), ...policy.native])].filter(id => Object.hasOwn(lhr.audits || {}, id)),
    reason: policy.reason,
  }]));
}
