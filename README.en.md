# Lighthouse SEO & GEO

[![Version](https://img.shields.io/badge/version-0.4.1-0969da)](#version-and-compatibility)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-13.6.0-F44B21?logo=lighthouse&logoColor=white)](#version-and-compatibility)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.19-339933?logo=node.js&logoColor=white)](#version-and-compatibility)
[![Audits](https://img.shields.io/badge/audits-42%20Advanced%20%7C%2034%20Basic-7b61ff)](#basic-or-advanced)
[![Site crawl](https://img.shields.io/badge/site%20crawl-optional-2ea44f)](#optional-cross-page-crawl)
[![Languages](https://img.shields.io/badge/languages-FR%20%7C%20EN-007acc)](#install-and-run)
[![CLI](https://img.shields.io/badge/CLI-supported-2ea44f?logo=gnubash&logoColor=white)](#two-entry-points-standalone-cli-and-lighthouse-plugins)
[![License](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-CI%20%2B%20Chrome-2ea44f?logo=githubactions&logoColor=white)](#development-and-validation)

[Français](README.md) · **English**

**42 complementary audits**, French and English reports, two plugin categories (Advanced SEO and GEO) and a **Performance · LCP** section in Advanced mode. Requires **Node.js 22.19+** and Chrome/Chromium; tested with **Lighthouse 13.6.0**.

## Why use Lighthouse SEO & GEO?

Native Lighthouse already covers many technical fundamentals. This project adds a specialized audit layer for **technical SEO**, **structured data**, **indexability**, **GEO / visibility in search and AI-powered experiences**, and site files that affect crawling.

Key advantages:

- **SEO + GEO in one audit** with two dedicated Lighthouse categories.
- **42 checks in Advanced mode**, covering metadata, canonical, hreflang, robots directives, indexability, structured data, JavaScript rendering, robots.txt, XML sitemaps and llms.txt.
- **34 checks in Basic mode** usable as Lighthouse plugins without additional network collection.
- **Bilingual reports** in French or English while keeping stable machine identifiers.
- **Detailed GEO / AI readiness** covering AI crawler policies, JSON-LD entities, author/publisher signals, dates, multimodal content, main-content structure, agentic readiness and Bing/Copilot controls.
- **Explainable diagnostics**: each rule exposes the finding, observed evidence, remediation and documentation reference.
- **Official references** including Google Search Central, Lighthouse documentation, RFC 9309, W3C, OpenAI and other relevant primary sources.
- **No arbitrary SEO folklore**: no penalty for word count, title length, H1 count or missing llms.txt.
- **Standalone CLI + Lighthouse plugin** using the same rule engine.
- **CI/CD-friendly output**: HTML for humans and JSON for automation.
- **Optional cross-page checks**: bounded crawling for internal links, canonical targets and reciprocal hreflang.
- **Explicit coverage states**: passed, anomaly, informational, partial, manual, not applicable or execution error.
- **Designed to evolve** with separated rules, translations and reference catalogs.

### Compatibility in 0.4.1

Lighthouse 13.6.0 recognizes the `License:` extension directive. The plugin distinguishes it from access rules. An HTTP 429 for `robots.txt` or `llms.txt` reports unverified content. A native 429 for `robots.txt` suppresses the additional plugin request.

### New in 0.4.0

Advanced mode adds **Performance · LCP** to the Lighthouse report. Compare the native metric with the timeline of LCP candidates and scroll events, including offscreen carousels. The diagnostic flags mandatory scrolling before the first observed candidate and user input. Scripted scrolling and CSS re-snapping can produce identical evidence. Repeat comparable loads with snap enabled later near the viewport, after load or on interaction, and check touch behavior. [Gabriel’s case study](https://www.gabi77.com/no-lcp-scroll-snap-mandatory) · [Chrome re-snapping after layout changes](https://web.dev/articles/snap-after-layout).

With `--crawl`, `audit.site.html` connects parsed sitemap entries to HTTP, redirects, canonical declarations and Googlebot directives within the existing 20-page budget. Pagination checks follow HTML anchors with rel=next or successive p/page parameters. New product IDs require identifiable JSON-LD Product entities on both pages. Recognized load-more buttons without a recognized link are manual checks.

An optional `--profile profile.json` accepts `[{"pathPrefix":"/products/","indexable":true}]`. The first matching prefix wins. Use `--baseline previous/audit.site.json` (0.4+, same entry URL) for an optional comparison. First-run checks need no history. The CLI evaluates intent and changes against fetched pages. Basic mode leaves sitemap and robots policy unverified.

```bash
npm run audit -- https://www.lemonde.fr/ --lang en --crawl --output reports/first
```

### Reading report priorities

![Pass · Error · Warning · Review · Information · Unverified](docs/status-en.svg)

✓ Pass · ✖ Error · ⚠ Warning · ◇ Review · ⓘ Information · ? Unverified. Exports keep their stable priority codes.

With `--crawl`, open `audit.site.html` for broken destinations, sources and anchors, canonical and alternate targets, repeated metadata and sample coverage. `audit.site.json` retains the detailed evidence. The llms.txt check reuses the response collected by Lighthouse.

### Basic or Advanced?

| Feature | Basic | Advanced |
|---|:---:|:---:|
| Page SEO/GEO audits | ✅ | ✅ |
| Dedicated Lighthouse categories | ✅ | ✅ |
| French / English | ✅ | ✅ |
| Initial HTML analysis | ✅ | ✅ |
| Custom collection | — | ✅ |
| Initial/rendered comparison | — | ✅ |
| robots.txt | — | ✅ |
| XML sitemaps | — | ✅ |
| llms.txt | — | ✅ |
| Advanced coverage summary | — | ✅ |
| Performance · LCP and scroll timeline | — | ✅ |
| Audit count | **34** | **42** |

**Advanced** is the default mode of the `lighthouse-seo-geo` launcher. **Basic** is useful when you want to stay closer to the standard Lighthouse plugin mechanism or avoid additional requests.

## Version and compatibility

The current project version is **0.4.1**. It is an initial functional release: APIs, rules and report generation are already tested, but the project is not yet considered a stable 1.0 release and is not yet published on npm.

Currently validated compatibility:

- Node.js **22.19 or newer**;
- Lighthouse **13.6.0**;
- locally installed Chrome or Chromium;
- Linux/macOS/Windows execution where Chrome is available;
- `CHROME_PATH` can explicitly select the Chrome executable;
- `--no-sandbox` remains an explicit option for containers that require it.

Lighthouse upgrades should be accompanied by integration tests to validate plugin APIs, gatherers and report rendering.

### Install a specific version

After tests pass on `main`, CI creates an annotated Git tag from the version in `package.json`: `0.4.1` becomes `v0.4.1`. Subsequent commits with the same version keep the existing tag on its original commit.

Once the tag is available on GitHub:

```bash
git clone --branch v0.4.1 --depth 1 https://github.com/gabi77/plugin-lighthouse-seo-geo.git
cd plugin-lighthouse-seo-geo
npm ci
node bin/lighthouse-seo-geo.js --version
```

## Visual overview

The visuals below are **generated automatically by CI from the project's local integration fixtures**. The overview uses scores from the real Lighthouse JSON report; detailed views are screenshots of the HTML report. No customer website is used.

### Report overview

![Lighthouse SEO and GEO overview](docs/screenshots/report-overview-en.svg)

The report keeps Lighthouse's native SEO category and adds dedicated **Advanced SEO** and **GEO** categories. Advanced mode also includes **Performance · LCP**.

<details>
<summary><strong>Show the Advanced SEO category</strong></summary>

![Advanced SEO category](docs/screenshots/seo-advanced-en.png)

</details>

<details>
<summary><strong>Show the GEO category</strong></summary>

![GEO category and AI diagnostics](docs/screenshots/geo-category-en.png)

</details>

<details>
<summary><strong>Show per-engine robots.txt diagnostics</strong></summary>

![robots.txt matrix for Google, Bing, OpenAI, Anthropic and Perplexity](docs/screenshots/robots-en.png)

</details>

<details>
<summary><strong>Show XML sitemap diagnostics</strong></summary>

![XML sitemap diagnostics](docs/screenshots/sitemaps-en.png)

</details>

<details>
<summary><strong>Show the optional llms.txt diagnostic</strong></summary>

![llms.txt diagnostic](docs/screenshots/llms-en.png)

</details>

### CLI

![lighthouse-seo-geo CLI help](docs/screenshots/cli-en.svg)

Screenshots are regenerated after a successful CI run on `main`, preventing rule, translation or Lighthouse rendering changes from leaving stale visual documentation.

## Install and run

Clone this private repository with an authorized account, then run:

```bash
npm ci
npm run audit -- https://www.lemonde.fr/ --lang en --output reports/lemonde-en
npm run audit -- https://www.lemonde.fr/ --lang fr --output reports/lemonde-fr
```

These URLs are usage examples, not published test results. Set `CHROME_PATH` to the browser executable if necessary. The launcher starts a temporary browser and generates:

- `audit.report.html`: Lighthouse report for your browser;
- `audit.report.json`: complete Lighthouse results;
- `audit.findings.json`: normalized findings and verification coverage;
- `audit.site.html` and `audit.site.json`: readable crawl summary and detailed evidence. The CLI writes both with `--crawl`, `--crawl-pages`, `--profile` or `--baseline`. A profile or baseline alone limits the crawl to the entry URL.

Repeating a run in the same output directory overwrites its reports. French is the launcher's default. `--lang en` selects English categories, titles, explanations, table headings, observations and corrections. Quoted page evidence retains its original language. Programmatic callers can use `auditUrl(url, {language: 'en', output: 'reports/site'})` from `scripts/audit.js`.

`--basic` runs the 34 plugin audits without the custom collector or additional requests for robots.txt, sitemaps or llms.txt. Advanced mode adds eight diagnostics and supports navigation audits only. It does not automatically integrate into Chrome DevTools or PageSpeed Insights. `--no-sandbox` is available explicitly for containers that require it; it is not enabled by default.

## Two entry points: standalone CLI and Lighthouse plugins

**1. Dedicated CLI**, from the repository after `npm ci`:

```bash
node bin/lighthouse-seo-geo.js https://www.lemonde.fr/ --lang en --mode advanced
node bin/lighthouse-seo-geo.js https://www.lemonde.fr/ --lang fr --mode basic
node bin/lighthouse-seo-geo.js --help --lang en
```

Run `npm link` in the repository to make the command available from other directories:

```bash
lighthouse-seo-geo https://www.lemonde.fr/ --lang en --output reports/lemonde
lighthouse-seo-geo --help --lang fr
lighthouse-seo-geo --version
```

The npm global executable directory must be on your `PATH` and writable for `npm link`. Running the file with `node` requires no global installation. Keep the repository and its dependencies: the linked command uses them. This package is not published on npm yet; do not assume `npx lighthouse-seo-geo` will download this project.

`npm run audit -- <URL> ...` remains supported. Options can precede or follow the URL. `--mode advanced` (default) runs 42 audits, including site-file diagnostics; `--mode basic` runs 34 plugin audits; `--basic` remains an alias. Both modes support `--lang fr|en`.

**2. Plugins within Lighthouse**, from the repository:

```bash
npx lighthouse https://www.lemonde.fr/ --config-path=./config/basic.js --locale=en-US
npx lighthouse https://www.lemonde.fr/ --config-path=./config/advanced.js --locale=fr
```

Both entry points share the same rules. The dedicated launcher adds normalized `audit.findings.json` to HTML/JSON reports; direct Lighthouse uses its native output options. Both require Chrome/Chromium.

CLI exit codes: `0` completed, `1` invalid arguments/launch failure/interrupted execution, `2` report containing an audit execution error. SEO findings or low scores do not automatically produce a nonzero exit code.

## Optional cross-page crawl

The Lighthouse report remains focused on the audited URL. Checks that genuinely require multiple pages are now available through an **optional bounded crawl**.

```bash
# Default: 20 pages, depth 1
lighthouse-seo-geo https://www.lemonde.fr/ --crawl --output reports/lemonde

# Custom budget
lighthouse-seo-geo https://www.lemonde.fr/ --crawl-pages 10 --crawl-depth 2 --output reports/lemonde
```

The default `--crawl` budget is intentionally limited to **20 pages** at depth **1**. The page count can be configured from **1 to 20** with `--crawl-pages`, and depth from **0 to 3** with `--crawl-depth`.

The generated `audit.site.json` checks only actually visited HTTP(S) pages on the **same origin**:

- internal links returning HTTP errors;
- canonical target availability and canonical redirects;
- reciprocal hreflang links on target pages;
- URLs that could not be verified within the crawl budget;
- cross-page content similarity using local shingles/Jaccard, with an 85% review threshold that is not a search-engine penalty threshold;
- consistency of repeated JSON-LD entities sharing the same `@id`.

Cross-origin canonical and hreflang targets are reported but not fetched automatically. The crawler also enforces timeouts, per-page size limits, redirect limits and a maximum number of analyzed links per page.

## What the report checks

The [complete rule catalog](docs/rules.en.md) describes each audit and its official reference. Findings include evidence, an expected criterion, the basis of the check, a suggested action and a documentation link. JSON-LD findings include property paths and the initial HTML block's line number where available.

| Area | Checks |
|---|---|
| Metadata and indexing | Title, description, HTML canonical, HTTP status, Googlebot directives, conflicts and preview parameters |
| Canonical and internationalization | HTML/HTTP canonical consistency, head placement, relative-URL guidance, local hreflang declarations and self-reference |
| Content structure | Headings, HTML anchors, generic link labels, image alternatives and HTML language |
| Structured data | JSON syntax, Schema.org context coverage, simple local `@id` resolution, selected Product/Offer/AggregateOffer/BreadcrumbList fields and Article recommendations |
| GEO | Observable Google indexing/snippet prerequisites, AI crawler policy separation, entity identity/linking, author/publisher consistency, editorial dates, multimodal readiness, main-content structure, agentic readiness, Bing/Copilot controls and manual content review |
| Advanced rendering | Initial/rendered text, metadata differences and HTTP/robots/noindex coverage summary |
| Site files | robots.txt retrieval and syntax, per-agent decisions, XML sitemaps and optional llms.txt |

Rich-result requirements, recommendations and editorial heuristics are distinguished. References point to Google where appropriate, or to W3C, OpenAI, RFCs and the llms.txt proposal for their respective subjects.

## Site-file diagnostics

| File | What is checked | Limits and interpretation |
|---|---|---|
| `robots.txt` | HTTP response, lines, User-agent groups, paths, unsupported Google directives, Sitemap declarations; documented matrix for Google, Bing, OpenAI, Anthropic and Perplexity search/training/user-fetch agents | 8 seconds, 500 KiB, five same-origin redirects. Missing files are not penalized. |
| XML sitemaps | robots.txt declarations, `/sitemap.xml`, `/sitemaps.xml`, indexes, gzip, XML namespace, absolute URLs, duplicate entries, fragments, `lastmod` dates and presence of the audited URL | Six fetched files total, one index level, 2 MiB decompressed per file, eight seconds and five redirects per fetch. Cross-origin and over-budget files remain unverified. |
| `llms.txt` | Optional root `/llms.txt`, Markdown parsing, initial H1 and HTTP(S) links | Linked pages are not fetched. No score penalty when missing and no guarantee of AI citation. |

All three file diagnostics are informational and excluded from scores. A sitemap can have any filename or be submitted separately in Search Console. Absence from conventional paths does not prove that no sitemap exists. Advanced CLI crawls can visit a sample of listed URLs within the page budget. XML checks exclude image/video extensions and cannot establish whether modification dates are accurate. Its collection budget is intentionally lower than Google's 50,000-entry / 50 MB uncompressed limit.

Robots and sitemap retrieval uses a diagnostic User-Agent and no browser cookies. Inaccessible files, HTML challenges, network failures and unsupported formats remain explicitly unverified. An allow rule does not prove that the WAF/CDN permits actual robot IP addresses. Search, training and user-triggered policies are kept separate. Blocking GPTBot, ClaudeBot or Google-Extended is not treated as a GEO score failure.

References: [Google robots.txt specification](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec), [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [llms.txt proposal](https://llmstxt.org/), [Google AI features](https://developers.google.com/search/docs/appearance/ai-features).

## Interpreting scores and coverage

The scored profile assumes a **public page intended for indexing**. An intentional `noindex` on an account, basket or staging page therefore fails that indexing check; this does not recommend removing it without considering the page's purpose.

Google indexability is scored once in Advanced SEO. GEO references that diagnostic and scores only Google snippet directives. A score of 100 can therefore coexist with an indexing block. Scores before 0.3.0 use different weights.

There are no arbitrary word-count, title-length, H1, FAQ or external-source quotas. Authors and dates depend on context. Missing JSON-LD declarations do not prove that the information is missing from the visible page. Structured-data checks do not provide exhaustive rich-result certification.

Normalized JSON retains stable machine status codes across languages to preserve integrations:

| Code | Meaning |
|---|---|
| `conforme-au-controle` | Passed the specific check |
| `anomalie` | Check failed |
| `informatif` | Informational diagnostic |
| `partiel` | Partial verification |
| `manuel` | Manual review |
| `non-applicable` | Not applicable |
| `erreur-execution` | Audit execution error |

The `language` field identifies localized report text. The normalized JSON also exposes `geoCoverage` groups (`technical`, `crawlerPolicy`, `entities`, `multimodal`, `agentic`, `manual`) without turning coverage into a predictive AI-visibility score. Evidence tables are limited to 200 items; warnings identify truncation, while rule conclusions use all analyzed items. Source line numbers refer to initial HTML, not the rendered DOM. Reports can contain private page content; review them before sharing.

## Direct Lighthouse use

After `npm ci`, create the output directory and run:

```bash
npx lighthouse https://www.lemonde.fr/ --config-path=./config/basic.js --locale=en-US --output=html --output=json --output-path=./reports/basic
npx lighthouse https://www.lemonde.fr/ --config-path=./config/advanced.js --locale=fr --output=html --output=json --output-path=./reports/advanced
```

`lighthouse-plugin-seo-advanced` and `lighthouse-plugin-geo-audit` are local npm workspace modules sharing `lighthouse-seo-geo-core`. **They are not published on npm yet.** Advanced configuration composes their audits directly and adds the eight custom diagnostics.

## Development and validation

```bash
npm run build
npm test
npm run test:integration
npm run test:cli
```

Unit tests cover HTML rules, localization, file parsing, retrieval failures, gzip and discovery budgets. Integration tests run real Lighthouse/Chrome against local correct and incorrect fixtures, and basic mode, in both languages: six runs with 42 Advanced or 34 Basic audits, plus a seventh navigation to check an offscreen carousel scroll and two further navigations to verify HTTP 429 in French and English. For containerized integration tests only, set `CHROME_NO_SANDBOX=1` if needed. GitHub CI retains integration reports for seven days; it does not publish packages or deploy anything.

Edit French rule implementations and `packages/core/i18n/en.json`, then run `npm run build`. English modules under `en/` are generated by translating source literals and template fragments, preserving interpolated page evidence. Do not edit generated modules directly. Audit languages are selected per invocation; concurrent reports do not share mutable language settings. Add appropriate tests and cite official documentation for new checks.

## Actual scope and remaining limits

Several items previously described as limitations are already implemented:

- **JavaScript**: Lighthouse renders the page and the plugin already compares initial HTML with rendered content and metadata;
- **structured data**: JSON-LD already receives syntax, context and selected profile checks including `Product`, `Offer`, `AggregateOffer`, `BreadcrumbList` and `Article`;
- **canonical**: HTML and HTTP canonical declarations are already compared; the optional crawl can now visit same-origin canonical targets and validate their HTTP status;
- **hreflang**: local declarations are already checked; the optional crawl can now verify return links on same-origin target pages;
- **broken links**: the optional crawl validates HTTP status for internal links that are actually visited.

The remaining limits are more specific:

- crawling remains **bounded**: 20 pages by default, configurable from 1 to 20; it is not intended to replace a crawler covering thousands of pages;
- the plugin does not automatically click consent managers, fill forms, authenticate or interact with every iframe;
- Schema.org checks are not an exhaustive certification of every type and cannot validate the factual correctness of business data;
- the plugin can validate that a canonical target responds correctly, but cannot know **Google's selected canonical** without Search Console data;
- it can inspect public crawling and indexing directives, but cannot prove that Google, Bing or an AI crawler actually crawled or indexed the URL without external logs or APIs;
- compatibility is currently validated with Lighthouse **13.6.0** and must be retested for future Lighthouse versions.

### Planned extensions

The most relevant next steps are now:

- additional structured-data profiles such as **LocalBusiness** and other Google-supported types;
- cross-origin hreflang crawling only in an explicitly authorized mode;
- optional Search Console or WAF/CDN log integrations when access is available.

[Official Lighthouse plugin documentation](https://github.com/GoogleChrome/lighthouse/blob/main/docs/plugins.md). MIT license: [LICENSE](LICENSE).
