# Native overlap review / Revue des redondances

Reviewed baseline: Lighthouse 13.8.0. The coverage registry is the source of audit ownership, mode and category weight. A related native audit is a reference, not evidence that two diagnostics are identical.

| Native owner | Complementary scope | Custom weight |
| --- | --- | --- |
| document-title, meta-description | Initial declaration multiplicity; absence belongs to native checks | 2, 1 respectively |
| canonical | Initial declaration, HTTP comparison, placement and rendered drift | 0 |
| hreflang | Local declaration and self-reference | 0 |
| is-crawlable, http-status-code | Scoped directives, contradictions and crawl/noindex interaction | 0 |
| image-alt, heading-order, landmark-one-main | Initial media sources and content structure, not accessibility verdicts | 0 |
| robots-txt, llms-txt | Detailed syntax/collection and destination evidence | 0 |
| largest-contentful-paint | Isolated second-navigation scroll diagnostic | 0 |

Other positive-weight rules without native references are JSON-LD syntax, robots preview parameter syntax, Product base properties, Offer prices, BreadcrumbList item properties and Google snippet blocking. These are local diagnostic weights, not predictions of Google ranking or citation. The plugin does not assign a second native score.

The regression test enforces zero category weight for every native-related custom audit except the two explicit multiplicity checks. Changes require review of the native snapshot and the complementary scope. This is a weighting guard, not automatic semantic deduplication: display rows can still overlap, and consumers should resolve relatedNativeAudits when presenting evidence.

FR : les diagnostics complémentaires conservent leurs preuves locales sans doubler la pondération des audits natifs. Les deux exceptions portent sur la multiplicité des balises initiales et non sur leur absence. La revue des doublons d'affichage reste distincte de celle des scores.
