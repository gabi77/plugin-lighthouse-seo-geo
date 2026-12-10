# Coverage policy — Lighthouse 13.6.0

This plugin complements Lighthouse. Native SEO, Accessibility and Agentic Browsing are enabled in both modes. Native Performance remains enabled in Advanced. The plugin does not execute WebMCP tools.

## Retired report audits

| Historical ID | Native audits / replacement |
|---|---|
| `seo-language-details` | `html-has-lang`, `html-lang-valid` |
| `seo-link-details` | `link-text`, `crawlable-anchors`, `link-name` |
| `seo-image-alternatives` | `image-alt` |
| `seo-anchor-specificity` | `link-text` |
| `geo-agentic-readiness` | `agent-accessibility-tree`, `button-name`, `label`, `select-name` |
| `geo-indexability` | `is-crawlable`, `seo-indexability-details` |

Historical rule definitions remain in the engine, but are no longer registered in the current report. Do not recycle retired IDs.

## Scoring

The following diagnostics remain visible but have zero custom category weight: `seo-canonical-details`, `seo-canonical-placement`, `seo-indexability-details`, `seo-hreflang-details`. Native scores are unchanged. Advanced SEO scores before and after this change are not directly comparable.

Native WebMCP audits own inventory, form coverage and schema validation. Availability depends on browser support. Existing llms.txt and multimodal diagnostics require finer scope review; complete semantic deduplication is not claimed yet.

## Maintenance

Coverage tests check retired IDs, existence of associated native audits and score ownership. Manual implementation review is still required on Lighthouse upgrades: identifier comparisons do not detect every semantic overlap.

Reference: [Lighthouse 13.6.0 native configuration](https://github.com/GoogleChrome/lighthouse/blob/v13.6.0/core/config/default-config.js). [Français](audit-coverage.md)
