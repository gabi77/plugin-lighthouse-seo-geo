import {makeAudit as makeFr} from './audit-engine.js';
import {makeAudit as makeEn} from './en/audit-engine.js';
import {seoRules as enSeo, geoRules as enGeo} from './en/rules.js';
import {bilingualAudit} from './i18n.js';
export {seoRules, geoRules, table} from './audit-engine.js';
export function makeAudit(rule) {
  const english = [...enSeo, ...enGeo].find(r => r.id === rule.id);
  if (!english) throw new Error(`Missing English rule: ${rule.id}`);
  return bilingualAudit(makeFr(rule), makeEn(english));
}

export {attachReportMetadata, pluginVersion, schemaVersion} from './report-metadata.js';
