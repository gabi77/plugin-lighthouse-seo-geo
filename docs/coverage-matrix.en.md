# Custom audit coverage matrix

Reviewed against Lighthouse 13.6.0. Native IDs below are related references, not claims of complete equivalence. Basic checks also run in Advanced; no new native results are copied. The concept key is a review guard, not a semantic detector.

| Audit | Owner | Mode | Weight | Concept | Native references | Scope |
|---|---|---|---:|---|---|---|
| `seo-title-details` | seo | basic | 2 | `title-multiplicity` | `document-title` | Initial title multiplicity, not absence. |
| `seo-description-details` | seo | basic | 1 | `description-multiplicity` | `meta-description` | Initial description multiplicity, not absence. |
| `seo-canonical-details` | seo | basic | 0 | `canonical-initial-evidence` | `canonical` | Initial HTML declaration evidence, unscored. |
| `seo-indexability-details` | seo | basic | 0 | `googlebot-directives` | `is-crawlable`, `http-status-code` | Explicit Googlebot declarations. |
| `seo-heading-structure` | seo | basic | 0 | `heading-initial-structure` | `heading-order` | Initial heading inventory and hierarchy, unscored. |
| `seo-hreflang-details` | seo | basic | 0 | `hreflang-local-evidence` | `hreflang` | Local declaration details, unscored. |
| `seo-jsonld-syntax` | seo | basic | 2 | `jsonld-json-syntax` | — | JSON syntax of JSON-LD blocks. |
| `seo-structured-data-profile` | seo | basic | 0 | `schema-type-profile` | — | Structured-data types and verification guidance. |
| `seo-robots-conflicts` | seo | basic | 0 | `robots-contradictions` | `is-crawlable` | Directive contradictions and restrictive precedence. |
| `seo-robots-parameters` | seo | basic | 1 | `preview-parameter-syntax` | — | Google preview parameter value validity. |
| `seo-canonical-http-consistency` | seo | basic | 0 | `canonical-http-evidence` | `canonical` | Initial HTML and HTTP evidence without duplicate native scoring. |
| `seo-canonical-placement` | seo | basic | 0 | `canonical-placement-evidence` | `canonical` | Head/body placement and declaration form. |
| `seo-hreflang-self-reference` | seo | basic | 0 | `hreflang-self-reference` | `hreflang` | Self-reference among local links. |
| `seo-jsonld-context` | seo | basic | 0 | `jsonld-context-limits` | — | JSON-LD context interpretation limits. |
| `seo-product-required-fields` | seo | basic | 2 | `product-rich-result-fields` | — | Product rich-result base properties. |
| `seo-product-offer-prices` | seo | basic | 2 | `product-offer-price-values` | — | Offer price values and consistency. |
| `seo-breadcrumb-required-fields` | seo | basic | 2 | `breadcrumb-item-fields` | — | BreadcrumbList item properties. |
| `seo-article-recommendations` | seo | basic | 0 | `article-recommended-fields` | — | Recommended Article properties. |
| `geo-snippet-eligibility` | geo | basic | 1 | `google-snippet-block` | — | Complete Google snippet blocking, not predictive. |
| `geo-snippet-controls` | geo | basic | 0 | `snippet-policy-inventory` | — | Per-agent policy inventory and data-nosnippet, unscored. |
| `geo-identity-signals` | geo | basic | 0 | `identity-entities` | — | Identities, sameAs and shared person/organization references. |
| `geo-entity-linking` | geo | basic | 0 | `entity-local-relations` | — | Local relationships and declared JSON-LD and HTML provenance. |
| `geo-author-publisher-consistency` | geo | basic | 0 | `editorial-authorship` | — | Editorial authors and publishers. |
| `geo-date-signals` | geo | basic | 0 | `editorial-date-consistency` | — | Syntax and order of declared editorial dates. |
| `geo-multimodal-readiness` | geo | basic | 0 | `media-source-entities` | `image-alt` | Initial media sources and entities, not alt text. |
| `geo-main-content-readiness` | geo | basic | 0 | `main-content-structure` | `landmark-one-main` | Initial main content structure, not an accessibility verdict. |
| `geo-bing-grounding-controls` | geo | basic | 0 | `bing-grounding-policy` | `is-crawlable` | Bing grounding-specific directives, unscored. |
| `geo-content-review` | geo | basic | 0 | `manual-content-value` | — | Human content-value review. |
| `seo-rendered-metadata-drift` | seo | advanced | 0 | `metadata-render-drift` | `document-title`, `meta-description`, `canonical`, `is-crawlable` | Initial versus rendered metadata differences. |
| `seo-robots-file` | seo | advanced | 0 | `robots-file-detailed-evidence` | `robots-txt` | Detailed syntax, collection limits and Sitemap declarations. |
| `seo-sitemap-files` | seo | advanced | 0 | `sitemap-google-limits` | — | Google limits, discovery and bounded sitemap reading. |
| `geo-field-timeline` | geo | advanced | 0 | `field-visibility-timeline` | — | Field timeline on isolated second navigation. |
| `geo-robots-access` | geo | advanced | 0 | `agent-specific-robots-policy` | `is-crawlable` | robots.txt decisions per agent, including AI. |
| `geo-rendered-content` | geo | advanced | 0 | `content-render-drift` | — | Initial versus rendered text differences. |
| `geo-google-access-summary` | geo | advanced | 0 | `robots-noindex-interaction` | `is-crawlable`, `http-status-code`, `robots-txt` | Interaction between crawl blocking and noindex. |
| `geo-llms-file` | geo | advanced | 0 | `llms-destination-structure` | `llms-txt` | Destinations, repetitions and H1 placement. |
| `perf-lcp-scroll-snap` | performance | advanced | 0 | `scroll-snap-lcp-diagnostic` | `largest-contentful-paint` | Second-navigation scroll timeline, not a replacement LCP measurement. |
| `aeo-question-sections` | aeo | basic | 0 | `question-section-passages` | — | Explicit questions and associated passages in initial HTML. |
| `aeo-faq-consistency` | aeo | basic | 0 | `faq-pair-correspondence` | — | Local textual correspondence of declared FAQPage pairs. |
| `aeo-qa-consistency` | aeo | basic | 0 | `qa-answer-correspondence` | — | Local correspondence of QAPage accepted or suggested answers. |
