import {fileURLToPath} from 'node:url';
import basic from './basic.js';
import seo from 'lighthouse-plugin-seo-advanced';
import geo from 'lighthouse-plugin-geo-audit';
import aeo from 'lighthouse-plugin-aeo-audit';
const path = relative => fileURLToPath(new URL(relative, import.meta.url));

export default {
  ...basic,
  // A plugin cannot extend a category already declared by a custom config.
  // Compose the same audit definitions directly in advanced mode.
  plugins: [],
  settings: {...basic.settings, onlyCategories: [...basic.settings.onlyCategories, 'performance']},
  artifacts: [{id: 'SeoGeoPage', gatherer: path('../gatherers/seo-geo-page.js')},
    {id: 'TimelineDiagnostic', gatherer: path('../gatherers/timeline-diagnostic.js')}],
  audits: [...seo.audits, ...geo.audits, ...aeo.audits, path('../gatherers/geo-field-audit.js'), path('../gatherers/lcp-snap-audit.js'), path('../gatherers/robots-audit.js'), path('../gatherers/rendered-audit.js'),
    path('../gatherers/metadata-drift-audit.js'), path('../gatherers/google-access-audit.js'), path('../gatherers/robots-file-audit.js'),
    path('../gatherers/sitemap-files-audit.js'), path('../gatherers/llms-file-audit.js')],
  categories: {
    'lighthouse-plugin-aeo-audit': aeo.category,
    performance: {auditRefs: [{id: 'perf-lcp-scroll-snap', weight: 0, group: 'diagnostics'}]},
    'lighthouse-plugin-seo-advanced': {...seo.category, auditRefs: [...seo.category.auditRefs, {id: 'seo-rendered-metadata-drift', weight: 0}, {id: 'seo-robots-file', weight: 0}, {id: 'seo-sitemap-files', weight: 0}]},
    'lighthouse-plugin-geo-audit': {
      ...geo.category,
      auditRefs: [{id: 'geo-field-timeline', weight: 0}, ...geo.category.auditRefs, {id: 'geo-robots-access', weight: 0}, {id: 'geo-rendered-content', weight: 0}, {id: 'geo-google-access-summary', weight: 0}, {id: 'geo-llms-file', weight: 0}],
    },
  },
};
