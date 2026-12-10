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
export const categoryWeight = rule => Object.hasOwn(nativeScoreOwners, rule.id) ? 0 : rule.weight;
export const nativeAgenticAudits = Object.freeze(['agent-accessibility-tree', 'webmcp-form-coverage',
  'webmcp-registered-tools', 'webmcp-schema-validity', 'cumulative-layout-shift', 'llms-txt', 'ard-schema']);
