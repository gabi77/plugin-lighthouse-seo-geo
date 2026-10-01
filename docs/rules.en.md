# Audit catalog

[Français](rules.md) · English

Each rule exposes evidence, a criterion, a suggested action and an official reference. Weights are plugin choices, not Google scores. Rich-result requirements are not universal SEO obligations. External JSON-LD contexts and aliases are not expanded. Partial checks remain explicit.

## seo-title-details

**The HTML title is unique and populated**

Checks initial HTML. Length is informative: no arbitrary character limit.

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/title-link).

## seo-description-details

**The description is unique and populated**

The description may be used to generate a snippet; it does not guarantee the snippet displayed by the search engine.

- Treatment: scored, weight 1; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/snippet).

## seo-canonical-details

**The declared HTML canonical is usable**

Checks the local HTML declaration. The target and HTTP canonicals are not checked; an external canonical can be legitimate.

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## seo-indexability-details

**No local Googlebot indexing obstacle detected**

Profile: public page intended for Google. Examines HTTP status and generic/Googlebot directives. Does not prove crawling or indexing.

- Treatment: scored, weight 3; confirmed errors only.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).

## seo-heading-structure

**Heading structure in initial HTML**

Editorial diagnostic: multiple H1 headings or a skipped level are not automatically an SEO error.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/title-link).

## seo-link-details

**HTML link diagnostics**

Inspects anchors in initial HTML. Does not visit targets or claim to detect all broken links.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).

## seo-language-details

**The document declares a valid language**

HTML/accessibility best practice. Google does not determine the content language solely from this attribute.

- Treatment: scored, weight 1; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://www.w3.org/International/questions/qa-html-language-declarations).

## seo-hreflang-details

**Local hreflang declarations are usable**

Checks languages and absolute HTTP(S) URLs. Reciprocal links and target status require a separate crawl.

- Treatment: scored, weight 1; confirmed errors only.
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

- Treatment: scored, weight 2; confirmed errors only.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## seo-canonical-placement

**HTML canonical placement and form**

Google supports relative canonicals but discourages them. They do not fail this check.

- Treatment: scored, weight 1; confirmed errors only.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## seo-hreflang-self-reference

**Hreflang: self-reference**

Compares with the observed final URL. Alternative canonicals and return links must be examined separately.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/specialty/international/localized-versions).

## seo-image-alternatives

**Images: text alternatives and context**

Local check only.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/google-images).

## seo-anchor-specificity

**Anchors: generic labels requiring context**

Local check only.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).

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

## geo-indexability

**No local Google indexing obstacle detected**

Technical prerequisite for a public page: HTTP 200 and no noindex applicable to Googlebot. Does not guarantee any AI citation.

- Treatment: scored, weight 3; confirmed errors only.
- Scope: initial HTML and observed HTTP response.
- [Official documentation](https://developers.google.com/search/docs/appearance/ai-features).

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

**Publisher and author identification**

Presence of declarations, without identity verification or authority measurement. An individual author is not required on every page.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).

## geo-date-signals

**Declared editorial dates**

Inventory of declared dates. A recent date is not itself evidence of quality, and timeless pages are not required to have dates.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).

## geo-content-review

**The content clearly meets the reader's needs**

Manual review: precise answers, verifiable facts, useful sources and topic-specific information. No mandatory FAQ, minimum length or llms.txt.

- Treatment: informational or manual; excluded from score.
- Scope: initial HTML.
- [Official documentation](https://developers.google.com/search/docs/appearance/ai-features).

## Advanced collection

### geo-robots-access

**robots.txt policy by engine**

Declared policy for the final URL, not proof of access from robot IP addresses. GPTBot concerns training, independently of OAI-SearchBot. [Google : robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro) · [OpenAI](https://developers.openai.com/api/docs/bots) · [robots.txt](https://www.rfc-editor.org/rfc/rfc9309). Informational; excluded from score.

### geo-rendered-content

**Initial content and JavaScript-rendered content**

Indicative main-text comparison; initial HTML and visible text are not strictly equivalent. No length threshold or JavaScript penalty. [Reference](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Informational; excluded from score.

### seo-rendered-metadata-drift

**Metadata: differences between initial HTML and rendered DOM**

Compares title, description, robots, googlebot, canonical and JSON-LD block counts. A difference is not automatically an error. [Google: JavaScript and SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Informational; excluded from score.

### geo-google-access-summary

**Google: prerequisite and coverage summary**

Combines HTTP, robots.txt and noindex. No verdict on actual indexing, WAF access or AI citation. [Google: AI features](https://developers.google.com/search/docs/appearance/ai-features). Informational; excluded from score.

### geo-llms-file

**llms.txt: optional diagnostic**

Checks /llms.txt if present: Markdown, initial heading and HTTP(S) links. No penalty for absence. This file is not a Google Search requirement or a guarantee of AI citation. [Proposition llms.txt](https://llmstxt.org/) · [Google](https://developers.google.com/search/docs/appearance/ai-features). Informational; excluded from score.

### seo-robots-file

**robots.txt: retrieval and directives**

Checks lines, User-agent groups, paths and Sitemap declarations. A missing file is not an SEO error. [Google documentation](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec). Informational; excluded from score.

### seo-sitemap-files

**XML sitemaps: discovery, structure and URLs**

Explores robots.txt Sitemap declarations, /sitemap.xml and /sitemaps.xml, including indexes and gzip. Limits: 6 files, depth 1, 2 MiB per file; other files remain unverified. [Google documentation](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Informational; excluded from score.

