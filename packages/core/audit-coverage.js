import {coverageRegistry} from './coverage-registry.js';

// A reviewed semantic coverage policy, not an automatic equivalence detector.
// Retired rule implementations remain available for historical consumers, but
// are deliberately excluded from generated plugin registrations.
export const retiredAudits = Object.freeze({
  "seo-language-details": {
    "native": [
      "html-has-lang",
      "html-lang-valid"
    ],
    "reason": "HTML language declaration and validity"
  },
  "seo-link-details": {
    "native": [
      "link-text",
      "crawlable-anchors",
      "link-name"
    ],
    "reason": "Anchor crawlability and accessible names"
  },
  "seo-image-alternatives": {
    "native": [
      "image-alt"
    ],
    "reason": "Alternative text checks"
  },
  "seo-anchor-specificity": {
    "native": [
      "link-text"
    ],
    "reason": "Generic anchor text heuristic"
  },
  "geo-agentic-readiness": {
    "native": [
      "agent-accessibility-tree",
      "button-name",
      "label",
      "select-name"
    ],
    "reason": "Agent and control accessibility"
  },
  "geo-indexability": {
    "native": [
      "is-crawlable",
      "http-status-code"
    ],
    "replacement": "seo-indexability-details",
    "reason": "Reference-only to an existing SEO result"
  }
});
export const nativeScoreOwners = Object.freeze({
  "seo-canonical-http-consistency": ["canonical"],
  "seo-canonical-details": [
    "canonical"
  ],
  "seo-canonical-placement": [
    "canonical"
  ],
  "seo-indexability-details": [
    "is-crawlable",
    "http-status-code"
  ],
  "seo-hreflang-details": [
    "hreflang"
  ]
});
export const activeRules = rules => rules.filter(rule => !Object.hasOwn(retiredAudits, rule.id));
export const categoryWeight = rule => {
  if (Object.hasOwn(retiredAudits, rule.id)) return 0;
  if (!Object.hasOwn(coverageRegistry, rule.id)) throw new Error(`Missing coverage policy for ${rule.id}`);
  const weight = coverageRegistry[rule.id].weight;
  const expected = Object.hasOwn(nativeScoreOwners, rule.id) ? 0 : rule.weight;
  if (weight !== expected) throw new Error(`Coverage weight drift for ${rule.id}: ${weight} != ${expected}`);
  return weight;
};
export const nativeAgenticAudits = Object.freeze(['agent-accessibility-tree', 'webmcp-form-coverage',
  'webmcp-registered-tools', 'webmcp-schema-validity', 'cumulative-layout-shift', 'llms-txt', 'ard-schema']);

// Specific, reviewed boundaries, in addition to the retirement and weighting rules.
export const complementaryAudits = Object.freeze({
  'seo-indexability-details': {native: ['is-crawlable', 'http-status-code'], uniqueCoverage: 'Explicit Googlebot declarations and combined generic restrictions'},
  'geo-google-access-summary': {native: ['is-crawlable', 'robots-txt', 'http-status-code'], uniqueCoverage: 'Interaction of a crawl block with a locally observed noindex directive'},
  'geo-multimodal-readiness': {native: ['image-alt'], uniqueCoverage: 'Initial media sources and structured media entities, not accessible names'},
  'geo-llms-file': {native: ['llms-txt'], uniqueCoverage: 'Resolved destinations, repeated destinations and heading placement beyond native H1 presence'}
});
