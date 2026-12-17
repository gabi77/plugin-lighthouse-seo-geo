# Lighthouse SEO & GEO

[Français](README.md) · **English**

[![Version](https://img.shields.io/badge/version-2.2.0-0969da)](CHANGELOG.md)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-13.8.0-F44B21?logo=lighthouse&logoColor=white)](#install-and-run-your-first-audit)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.19-339933?logo=node.js&logoColor=white)](#install-and-run-your-first-audit)
[![Audits](https://img.shields.io/badge/audits-40%20Advanced%20%7C%2035%20Basic-7b61ff)](#choose-a-mode)
[![Site crawl](https://img.shields.io/badge/site%20crawl-optional-2ea44f)](#crawl-multiple-pages-and-compare-runs)
[![Languages](https://img.shields.io/badge/languages-FR%20%7C%20EN-007acc)](README.md)
[![CLI](https://img.shields.io/badge/CLI-supported-2ea44f?logo=gnubash&logoColor=white)](#choose-a-mode)
[![License](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-CI%20%2B%20Chrome-2ea44f?logo=githubactions&logoColor=white)](#development-and-versions)

The plugin extends Lighthouse with technical SEO checks, diagnostics for search engines and AI assistants (GEO), and a Largest Contentful Paint (LCP) timeline. For example, you can trace a URL listed in a sitemap to its final destination and identify the HTTP header that sets `noindex`.

**2.0.0 migration**: [guide for external integrators](docs/migration-2.0.en.md).

## Install and run your first audit

You need **Node.js 22.19 or later**, npm, and Chrome or Chromium. The repository pins Lighthouse **13.8.0**. Set `CHROME_PATH` to your browser executable if the CLI cannot find it.

```bash
git clone https://github.com/gabi77/plugin-lighthouse-seo-geo.git
cd plugin-lighthouse-seo-geo
npm ci
npm run audit -- https://www.lemonde.fr/ --lang en --output reports/first
```

Open **`reports/first/audit.report.html`**. The first audit runs in Advanced mode on one page and requires no previous report. To install a specific published version, add `--branch v2.2.0` to the clone command once it appears in the [tag list](https://github.com/gabi77/plugin-lighthouse-seo-geo/tags). Install the package from the Git repository.

## Choose a mode

There are **35 checks in Basic mode** and **40 checks in Advanced mode**. These counts cover the project's own audits, in addition to native Lighthouse SEO, Accessibility and Agentic Browsing.

| Feature | Basic | Advanced (default) |
|---|---|---|
| Advanced SEO and GEO on the initial HTML and HTTP response | Yes | Yes |
| AEO: question sections, FAQPage and QAPage correspondence (unscored) | Yes | Yes |
| Native Agentic Browsing (WebMCP, llms.txt, ARD) and Accessibility | Yes | Yes |
| Initial HTML compared with the rendered DOM | — | Yes |
| robots.txt and llms.txt diagnostics | Native artifacts | Public robots collection and native llms.txt artifact |
| XML sitemaps and RSS/Atom inspection | — | Yes |
| Semantic, commercial, AEO and date evidence | — | Yes (CLI) |
| Identified HTTP test profiles | — | Opt-in `--agent-probes` (CLI) |
| Field availability and GEO timeline | — | Yes |
| Native Lighthouse Performance and scroll diagnostics | — | Yes |
| Optional CLI crawl | Yes | Yes, including sitemap and robots policy checks |
| Audit count | **35** | **40** |

**Dedicated CLI.** To use the command from any directory, run `npm link` in the repository after `npm ci`. Alternatively, use `npm run audit --` from the repository.

```bash
lighthouse-seo-geo https://www.lemonde.fr/ --mode basic --lang en
lighthouse-seo-geo --help --lang en
lighthouse-seo-geo --version
```

**Direct Lighthouse use.** Run either configuration from the repository root. Basic composes the three local plugins and four native-artifact diagnostics. Advanced adds the gathering needed for rendering, site files and LCP. Use the dedicated CLI for cross-page exports and report comparison.

```bash
npx lighthouse https://www.lemonde.fr/ --config-path=./config/basic.js --locale=en-US
npx lighthouse https://www.lemonde.fr/ --config-path=./config/advanced.js --locale=en-US
```

[Advanced evidence: scope, limits and optional HTTP profiles](docs/advanced-evidence.en.md).

## Read the diagnostics

The [coverage policy](docs/audit-coverage.en.md) documents retired audits and native score ownership. Existing audit IDs are not reused for different meanings.

| Section | What to look for |
|---|---|
| **Advanced SEO** | Multiple titles or descriptions, HTML and HTTP canonicals, Googlebot directives, hreflang and structured data. JSON-LD paths identify the affected product property. A visible price comparison requires an identifiable offer and comparable values. |
| **GEO** | The robots rule applicable to each agent and URL, search or training purpose, snippet controls and editorial signals. Native SEO owns overall indexability; GEO only cross-checks crawl blocking and noindex. Only Google snippet eligibility contributes to the GEO score, so a score of 100 can coexist with a noindex directive. |
| **AEO** | Initial HTML question passages and local correspondence with declared FAQPage or QAPage answers. No score, mandatory FAQ or prediction. CSS/JS visibility and semantic meaning require manual review. |
| **Performance · LCP** | Read the LCP of the first load in the Performance category. LCP candidates, user input and scroll events in the timeline come from the second load. If an offscreen carousel with CSS `mandatory` snapping scrolls before the first candidate, repeat comparable runs with snap enabled later. Timing alone cannot establish that CSS caused a `NO_LCP` error. |

The report distinguishes scored failures, recommendations, partial checks and manual observations. Scores describe the observed navigation. Actual indexing and citations in AI responses require separate evidence. The [audit catalog](docs/rules.en.md) lists each rule and its reference. The [LCP and scroll-snap case study](https://www.gabi77.com/no-lcp-scroll-snap-mandatory) explains the performance diagnostic.

![Report priorities](docs/status-en.svg)

**Site files.** Since 0.4.1, `License:` in robots.txt is recognized as metadata independent of access rules. HTTP 429 on robots.txt or llms.txt reports rate-limited collection and unverified content. A native Lighthouse 429 on robots.txt suppresses the additional plugin request. The complementary llms.txt diagnostic reuses the native artifact and focuses on resolved destinations, repetitions and heading placement beyond native checks. Links are not visited; absence does not affect the custom score.

### GEO timeline in SVG

![GEO timeline of the article test fixture](docs/screenshots/geo-timeline-en.svg)

In Advanced mode, open **“When does page information become available?”** in the GEO category in `audit.report.html`. The header counts visible fields and names those still missing at the end of observation. For a price or an opening paragraph, it also shows the delay from the end of the HTML response to the first visible text observation when both timestamps are available. Select a step to show its evidence. The “Compare fields by source” table compares the HTML, JSON-LD and visible text side by side. The CLI also writes **`audit.geo-timeline.svg`**, a standalone offline asset. Direct Lighthouse runs include the chronological evidence table.

Product pages track the heading, price, currency and availability. Articles track the heading, author, publication date and opening paragraph. Optional SKU, aggregate rating, review count and modification date appear when declared or observed. Generic pages track the heading and first paragraph. Initial markup uses the document response end time, even when streaming lets the browser render earlier. Visible text is sampled every 200 ms and once when observation ends. Selectors use explicit markup, including `itemprop` and Magento’s final price. An unobserved field describes the sampling window. In v0.6.0, Lighthouse measures performance first with its usual scoring weights. After the trace ends, Advanced reloads the page in a fresh Chrome context and observes fields and scrolling for up to eight seconds from navigation start. All timeline events, including the last LCP candidate, belong to this second load. The header reports the native LCP from the first load. If the second load fails, the native result remains available. The timeline works on the first run, including pages without an LCP candidate.

## Crawl multiple pages and compare runs

The CLI takes **one entry URL**. With `--crawl`, it explores up to **20 same-origin pages** at a default depth of **1**. The report groups broken destinations with their sources and anchor text. It also shows canonical redirects, hreflang return links, repeated metadata and HTML pagination links. Unvisited URLs remain identifiable in the results.

```bash
npm run audit -- https://www.lemonde.fr/ --lang en --crawl --output reports/before
npm run audit -- https://www.lemonde.fr/ --lang en --crawl \
  --baseline reports/before/audit.site.json --output reports/after
```

Open **`reports/after/audit.site.html`** to see changes. The baseline must be a cross-page report from 0.4 or later with the same entry URL. Separate output directories preserve both sets of evidence.

| CLI option | Use |
|---|---|
| `--lang fr\|en` | Diagnostic language. Defaults to French. Quoted page content retains its original language. |
| `--mode advanced\|basic` | Collection mode. `--basic` is a shortcut. |
| `--crawl-pages 10 --crawl-depth 2` | Example custom budget. Allowed ranges are 1–20 pages and 0–3 levels. |
| `--profile profile.json` | Apply the first rule whose prefix matches the URL path. |
| `--baseline path/audit.site.json` | Compare the current crawl with a saved run. |
| `--output directory` | Report directory. Defaults to `reports/`. |
| `--no-sandbox` | Explicit Chrome launch option for containers that require it. |

Example `profile.json` for a store:

```json
[
  {"pathPrefix": "/catalog/", "indexable": true},
  {"pathPrefix": "/checkout/", "indexable": false}
]
```

The profile declares intent for the cross-page diagnostic. Combine `--profile` with `--crawl` to apply it to several pages. A profile or baseline alone limits collection to the entry URL.

## Output files

| File | Contents |
|---|---|
| `audit.report.html` | Open this for page-level Lighthouse findings and, in Advanced mode, the LCP timeline. |
| `audit.report.json` | Full Lighthouse results. |
| `audit.findings.json` | Plugin findings, evidence, priorities and coverage for CI. IDs and codes are stable across French and English. |
| `audit.site.html`, `audit.site.json` | Cross-page summary and detailed evidence. Produced with a crawl, profile or baseline. |

The CLI exits with **0** for a completed audit, **1** for an argument or launch error or interrupted execution, and **2** for a report containing an execution error. An ordinary SEO finding can appear in a report with exit code 0.

<details>
<summary>View report and CLI screenshots</summary>

![GEO diagnostics](docs/screenshots/geo-category-en.png)

[Score overview](docs/screenshots/report-overview-en.svg) · [Advanced SEO](docs/screenshots/seo-advanced-en.png) · [Robots matrix](docs/screenshots/robots-en.png) · [Sitemaps](docs/screenshots/sitemaps-en.png) · [llms.txt](docs/screenshots/llms-en.png) · [CLI help](docs/screenshots/cli-en.svg)

</details>

## Development and versions

Edit rules in `packages/core/` and translations in `packages/core/i18n/en.json`. Regenerate the English modules and catalogs before running the tests:

```bash
npm run build
npm test
npm run test:integration
npm run test:cli
```

Integration tests run Chrome against local fixtures, including an offscreen carousel and HTTP 429 responses. `CHROME_PATH` points to the Chrome or Chromium executable. In a container running as root, Chrome refuses to start with its sandbox: run `CHROME_NO_SANDBOX=1 npm run test:integration` and `CHROME_NO_SANDBOX=1 npm run test:cli` instead.

The `npm test` script quotes the pattern, `node --test "test/*.test.js"`, so Node expands it itself, without relying on the shell. Running the tests without npm, on Node 22 or from another repository that embeds this plugin, needs the same form, for example `node --test "tests/*.test.mjs"`. Without quotes, a shell that does not expand the pattern passes it through unchanged and Node finds no file.

`npm run measure:sitemaps` measures the memory and CPU time of sitemap reading on synthetic 50 MB files, adversarial cases included.

Once tests pass on `main`, GitHub Actions creates the annotated `vX.Y.Z` tag corresponding to the version in `package.json`. The workflow then publishes the version under **Releases** with notes generated by GitHub. Reruns preserve the existing tag and published release.

[Changelog](CHANGELOG.md) · [MIT license](LICENSE)

[Complete custom audit coverage matrix](docs/coverage-matrix.en.md) — reviewed native references, scope, owners and weights.

[AEO methodology and limitations](docs/aeo.en.md).

GEO provenance (JSON-LD and HTML), identity and date diagnostics remain informational: they do not verify remote sources, identity reliability or citations by AI engines.

[WebMCP: complementary observations and limitations](docs/webmcp.en.md).

[RSS and Atom: discovery, inspection and declared freshness](docs/feeds.en.md).

[Cross-page editorial and technical coherence](docs/editorial-coherence.en.md).

[Stability protocol, memory and audit timing benchmarks](docs/stability.en.md).

### Resource qualification

The 2.2.0 comparisons use 2.1.0 as their reference. The protocol covers Node CPU, sampled Linux process-tree resources and sequential or concurrent local audits. Production concurrency is unchanged. No quantified savings are claimed without measurements. [Qualification protocol](docs/resource-qualification-2.2.md).
