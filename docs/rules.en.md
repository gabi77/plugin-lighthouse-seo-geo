# Audit catalog

[Français](rules.md) · English

Each rule exposes evidence, a criterion, a suggested action and an official reference. Weights are plugin choices, not Google scores. Rich-result requirements are not universal SEO obligations. External JSON-LD contexts and aliases are not expanded. Partial checks remain explicit.

## seo-title-details

**One HTML title declaration in the head**

Checks initial HTML. Length is informative: no arbitrary character limit.

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/title-link).

## seo-description-details

**One description declaration in the initial HTML**

The description may be used to generate a snippet; it does not guarantee the snippet displayed by the search engine.

- Treatment: scored, weight 1; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/snippet).

## seo-canonical-details

**The declared HTML canonical is usable**

Checks the local HTML declaration. The target and HTTP canonicals are not checked; an external canonical can be legitimate.

- Treatment: diagnostic excluded from category score; native scoring takes precedence.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## seo-indexability-details

**Googlebot-specific indexing directives**

Complementary diagnostic: explicit Googlebot declarations and combined generic restrictions. HTTP status and the overall verdict belong to native Lighthouse audits. Does not prove indexing.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).

## seo-heading-structure

**Heading structure in initial HTML**

Editorial diagnostic: multiple H1 headings or a skipped level are not automatically an SEO error.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/title-link).

## seo-hreflang-details

**Local hreflang declarations are usable**

Checks languages and absolute HTTP(S) URLs. Reciprocal links and target status require a separate crawl.

- Treatment: diagnostic excluded from category score; native scoring takes precedence.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/specialty/international/localized-versions).

## seo-jsonld-syntax

**JSON-LD blocks contain valid JSON syntax**

Syntax validation only: does not certify Schema.org or rich result eligibility. Microdata and RDFa are not analyzed.

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## seo-structured-data-profile

**Structured data: types and suggested checks**

JSON-LD inventory and guidance by detected type, without exhaustive property or truthfulness validation.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## seo-robots-conflicts

**Robots directives: contradictions and restrictive effect**

Analyzes generic and Googlebot combinations. Other robots' rules remain independent.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).

## seo-robots-parameters

**Google preview parameter values**

Checks max-snippet, max-image-preview and max-video-preview; not every possible directive.

- Treatment: scored, weight 1; confirmed errors only.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).

## seo-canonical-http-consistency

**Canonical consistency between HTML and HTTP headers**

Compares local declarations; does not visit the target or determine Google's selected canonical.

- Treatment: diagnostic excluded from category score; native scoring takes precedence.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## seo-canonical-placement

**HTML canonical placement and form**

Google supports relative canonicals but discourages them. They do not fail this check.

- Treatment: diagnostic excluded from category score; native scoring takes precedence.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## seo-hreflang-self-reference

**Hreflang: self-reference**

Compares with the observed final URL. Alternative canonicals and return links must be examined separately.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/specialty/international/localized-versions).

## seo-jsonld-context

**JSON-LD: scope of Schema.org validation**

Local check only.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## seo-product-required-fields

**Product: basic product snippet properties**

Checks name and the presence of an offers/review/aggregateRating branch. Not full Product or merchant listing certification.

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/product-snippet).

## seo-product-offer-prices

**Product: Offer and AggregateOffer prices**

Product snippets profile. Offer: currency recommended; AggregateOffer: currency required. Simple local @id references. Does not check visible prices or stock.

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/product-snippet).

## seo-breadcrumb-required-fields

**BreadcrumbList: breadcrumb item properties**

Local validation of essential fields; does not check navigation relevance or target accessibility.

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb).

## seo-article-recommendations

**Article: Google markup recommendations**

Google specifies no mandatory Article property in this documentation. Guidance only, without a penalty or promise of rich results.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/article).

## geo-snippet-eligibility

**Google snippets are not fully disabled**

Profile: public page intended for Google's AI features. An intentional restriction remains legitimate; the score measures only this technical prerequisite.

- Treatment: scored, weight 1; confirmed errors only.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/appearance/ai-features).

## geo-snippet-controls

**Snippet restrictions for search engines**

Directives are shown per agent. A restriction may be intentional; no automatic penalty.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/appearance/ai-features).

## geo-identity-signals

**Declared identity entities**

Inventories JSON-LD identities and examines sameAs references and identifiers shared by Person and Organization/LocalBusiness. No identity or remote URL is verified; no optional field is required.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/organization).

## geo-entity-linking

**JSON-LD relationships and editorial provenance**

Examines JSON-LD relationships, citation/isBasedOn and HTML cite, q[cite] and blockquote[cite] elements. Does not verify actual visibility, remote sources, factual accuracy or citations by AI engines.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## geo-author-publisher-consistency

**Authors and publishers of editorial content**

For Article, NewsArticle and BlogPosting, inventories authors and the publisher without requiring an individual author on other page types.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/article).

## geo-date-signals

**Declared and consistent editorial dates**

Checks the syntax and ordering of datePublished/dateModified when these properties exist. No date is required for timeless pages.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/structured-data/article).

## geo-multimodal-readiness

**Media sources and multimedia entities**

Initial HTML diagnostic: declared sources and ImageObject/VideoObject entities. Text alternatives belong to Lighthouse Accessibility. No media quota or network availability check.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## geo-main-content-readiness

**The main content is identifiable**

Structure diagnostic: favors identifiable main content and readable HTML without requiring perfect semantic markup or a minimum word count.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## geo-bing-grounding-controls

**Directives that may limit Bing/Copilot and grounding**

Bing-specific diagnostic: noindex, nosnippet, noarchive and nocache may limit indexing, citations or grounding depth according to Bing documentation.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a).

## geo-content-review

**Content quality and distinctive value**

Manual review: non-commodity content, useful experience or expertise, verifiable facts, sources where relevant, and a clear answer to the need. No word quota, FAQ or llms.txt is required.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## Advanced collection

### geo-robots-access

**robots.txt matrix — Search, AI and training**

Separately presents search, grounding, training and user-initiated access. A training preference is not treated as a ranking signal. User-Agent strings can be spoofed: this diagnostic does not replace IP/WAF verification. [Google](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) · [OpenAI](https://developers.openai.com/api/docs/bots) · [Anthropic](https://support.anthropic.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) · [Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) · [Bing](https://www.bing.com/webmasters/help/help/which-crawlers-does-bing-use-8c184ec0). Informational; excluded from score.

### geo-rendered-content

**Initial content and JavaScript-rendered content**

Indicative main-text comparison; initial HTML and visible text are not strictly equivalent. No length threshold or JavaScript penalty. [Reference](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Informational; excluded from score.

### seo-rendered-metadata-drift

**Metadata: differences between initial HTML and rendered DOM**

Compares title, description, robots, googlebot, canonical and JSON-LD block counts. A difference is not automatically an error. [Google: JavaScript and SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Informational; excluded from score.

### geo-google-access-summary

**Google: robots.txt and noindex interaction**

Examines when robots.txt prevents Googlebot from reading a noindex directive. HTTP and overall indexability remain native; no proof of indexing or citation. [Google: AI features](https://developers.google.com/search/docs/appearance/ai-features). Informational; excluded from score.

### geo-llms-file

**llms.txt: optional diagnostic**

Complementary analysis of /llms.txt: resolved destinations, repetitions and Markdown structure not covered by Lighthouse. No penalty for absence. This file is not a Google Search requirement or a guarantee of AI citation. [Proposition llms.txt](https://llmstxt.org/) · [Google](https://developers.google.com/search/docs/appearance/ai-features). Informational; excluded from score.

### seo-robots-file

**robots.txt: retrieval and directives**

Checks lines, User-agent groups, paths and Sitemap declarations. A missing file is not an SEO error. [Google documentation](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec). Informational; excluded from score.

### seo-sitemap-files

**XML sitemaps: discovery, structure and URLs**

Explores robots.txt Sitemap declarations, /sitemap.xml and /sitemaps.xml, including indexes and gzip. Google limits applied: 50,000 entries and 50 MB uncompressed per sitemap. Bounded collection: 6 files read (2 in parallel), at most 12 requests, depth 1, same origin, 60 s in total; other files remain unverified. [Google documentation](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Informational; excluded from score.

### geo-field-timeline

Initial HTML, JSON-LD and first observed visible text by field, with the browser LCP candidate from a second load after Lighthouse measurement. Informational.

### perf-lcp-scroll-snap

Scroll and LCP candidate timeline from the second load, unscored. [Case study](https://www.gabi77.com/no-lcp-scroll-snap-mandatory).

## AEO — Questions and answers

[AEO methodology and limitations](aeo.en.md). Three informational diagnostics, unscored.
