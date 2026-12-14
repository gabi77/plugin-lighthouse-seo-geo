import {retiredAuditMigration} from './retired-audit-migration.js';
import {enrichReportActions} from './report-actions.js';
import {readFileSync} from 'node:fs';

// The package manifest is the single source of the installed plugin version.
export const pluginVersion = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
export const schemaVersion = '3.2.0';

export function attachReportMetadata(lhr, mode) {
  if (!['basic', 'advanced'].includes(mode)) throw new TypeError('Invalid SEO/GEO report mode');
  if (!lhr || typeof lhr !== 'object' || Array.isArray(lhr)) throw new TypeError('Expected a Lighthouse result');
  lhr.seoGeo = {pluginVersion, schemaVersion, mode, retiredAudits: retiredAuditMigration(lhr)};
  const aeo = lhr.categories?.['lighthouse-plugin-aeo-audit'];
  // An entirely unweighted diagnostic category is not a failing score.
  if (aeo && aeo.auditRefs?.length && aeo.auditRefs.every(ref => ref.weight === 0)) aeo.score = null;
  return enrichReportActions(lhr);
}
