import {enrichReportActions} from './report-actions.js';
import {readFileSync} from 'node:fs';

// The package manifest is the single source of the installed plugin version.
export const pluginVersion = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
export const schemaVersion = '2.0.0';

export function attachReportMetadata(lhr, mode) {
  if (!['basic', 'advanced'].includes(mode)) throw new TypeError('Invalid SEO/GEO report mode');
  if (!lhr || typeof lhr !== 'object' || Array.isArray(lhr)) throw new TypeError('Expected a Lighthouse result');
  lhr.seoGeo = {pluginVersion, schemaVersion, mode};
  return enrichReportActions(lhr);
}
