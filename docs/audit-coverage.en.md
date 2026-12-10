# Coverage policy — Lighthouse 13.8.0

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

The following diagnostics remain visible but have zero custom category weight: `seo-canonical-details`, `seo-canonical-http-consistency`, `seo-canonical-placement`, `seo-indexability-details`, `seo-hreflang-details`. Native scores are unchanged. Advanced SEO scores before and after this change are not directly comparable.

Native WebMCP audits own inventory, form coverage and schema validation. Availability depends on browser support. Since 0.8.1 the complementary boundaries are explicit:

| Custom audit | Native owner | Unique coverage |
|---|---|---|
| `geo-llms-file` | `llms-txt` | Resolved destinations, repetitions, H1 placement when present; no link visits |
| `geo-multimodal-readiness` | `image-alt` | Initial HTML media sources and multimedia entities, without alt checks |
| `seo-indexability-details` | `is-crawlable`, `http-status-code` | Googlebot-specific directives combined with generic restrictions; unscored |
| `geo-google-access-summary` | `is-crawlable`, `robots-txt`, `http-status-code` | Crawl blocking and noindex interaction; evidence limits |

The findings JSON references native Agentic Browsing audits without counting them as custom audits. Full semantic deduplication still requires manual review.

## Maintenance

Coverage tests check retired IDs, existence of associated native audits and score ownership. Manual implementation review is still required on Lighthouse upgrades: identifier comparisons do not detect every semantic overlap.

Reference: [Lighthouse 13.8.0 native configuration](https://github.com/GoogleChrome/lighthouse/blob/v13.8.0/core/config/default-config.js). [Français](audit-coverage.md)

## Exhaustive registry

[Coverage matrix](coverage-matrix.en.md): all 40 custom audit IDs, one category owner, execution mode, reviewed concept, native references, scope and category weight. A version-pinned snapshot of all native category memberships and weights detects additions, removals and changed weights at CI time. Canonical HTTP consistency remains evidence-only because Lighthouse already collects HTTP Link headers. Semantic changes still require manual review.

13.8.0 review: `frame-title-unique` remains native Accessibility (weight 0). The complementary llms.txt diagnostic does not require a Markdown MIME type and retains destination, repetition and heading-placement checks distinct from native checks. WebMCP artifacts still lack security annotations.
