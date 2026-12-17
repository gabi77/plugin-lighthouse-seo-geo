# Changelog

All notable changes to this project are documented in this file.

## 2.2.0 — unreleased

- Close Chrome after Lighthouse returns, before report generation and supplementary processing; preserve error-path cleanup.
- Reuse the initial navigation model for Advanced evidence and share parsed roots for bounded feed and WebMCP declarations.
- Assemble supplementary HTML panels once while preserving the previous renderer interfaces.
- Reduce temporary rendered-DOM collections without changing evidence limits; reuse selector and visibility results within each timeline sample while retaining the isolated eight-second observation.
- Defer optional Advanced, agent-probe and site-crawl modules until needed.
- Decode crawl responses incrementally and reduce temporary shingle allocations without changing byte limits, request order or similarity thresholds.
- Extend comparative benchmarks with Node CPU time, sampled Linux descendant CPU ticks and aggregate RSS, and bounded local sequential/concurrent load batches. Sampling may miss short-lived processes and RSS counts shared pages repeatedly. No quantified improvement is claimed pending qualification.
- Preserve Lighthouse 13.8.0, LHR schema 3.2.0, Findings schema 1 and 35/40 Basic/Advanced custom audit counts.

## 2.1.0 — 2026-12-17

- Expose existing initial-HTML question source lines in structured AEO findings, with null for missing or ambiguous locations; preserve existing report schemas and scoring.
- Share the locale-neutral document model and navigation cache between French and English audits; retain localized evidence labels.
- Cache compiled ICU plural formatters with bounded per-locale storage; add bilingual ICU argument and plural contract checks.
- Avoid duplicate full CI runs on feature branch pushes while retaining pull request and main validation.
- Extend isolated npm package smoke tests to real Chrome navigation in both languages.
- Add repeated browser comparisons against v2.0.0, with median, minimum and maximum elapsed times and Node RSS summaries. Chrome memory is excluded; no combined speedup is claimed without measurement.
- Extend end-to-end report regression tests with structured AEO source evidence across modes and languages. Keep Lighthouse 13.8.0 and LHR schema 3.2.0 / Findings schema 1.

## 2.0.0 — 2026-12-16

- Explicit LHR metadata, public enrichment API, synchronized CLI HTML/JSON, versioned LHR and Findings schemas.
- Stable action and coverage fields; structured AEO, JSON-LD, indexability and snippet evidence; FAQ summary cardinality change and cross-audit references.
- Null AEO category score; no active audit ID or weight changes relative to v1.0.0; six previously retired IDs are now exposed in migration metadata only.
- Pin reviewed Lighthouse 13.8.0 peer compatibility; preserve native score ownership and isolated LCP observation.
- Index document lookups, share AEO extraction, render HTML once, bound excerpts, reuse DOM snapshots and avoid redundant network requests.
- Comparative benchmarks and optional phase timing. Core gains are measured on synthetic documents; full browser speedup is not established.
- Migration guides: [FR](docs/migration-2.0.md) / [EN](docs/migration-2.0.en.md). Release checks include isolated package installation, bilingual translation tests, and exact native and custom audit ownership and effective weights.

## 1.0.0 — 2026-12-10

- Target reviewed Lighthouse 13.8.0 with a regenerated npm lockfile and preserved native audit weights.
- Redistribute four native-artifact diagnostics to Basic: 35 Basic and 40 Advanced custom audits.
- Add unscored Advanced semantic JSON-LD, commercial, AEO, content availability, editorial date, resource and declarative form evidence; optional identified HTTP profile tests respect collection policy.
- Extend optional timeline observations with SKU, aggregate rating, review count and modification date. Compare explicitly identified product aggregates and reverse variant references.
- Correct CLI profile/baseline handling, bound retained collection data and normalize text once for capped field comparisons.
- Provide comparative audit timing and Node RSS benchmark, public smoke protocol, bilingual documentation and screenshot validation. No guarantee of indexing, citation or verified crawler identity.

## 0.13.0 — 2026-12-10

- Extend existing cross-page JSON-LD identity comparison with supported contexts, explicit identifiers, author/publisher references and sameAs evidence; differences require review.
- Inspect observed canonical chains and cycles, reciprocal hreflang assignments, and metadata changes across historical reports.
- Correlate bounded RSS/Atom content URL samples with sitemap samples and observed crawl pages. Missing sample evidence remains unverified.
- Extend bilingual site reports and document evidence limitations. Add 12 regression tests; CI validated 188 unit tests and Chrome/CLI integration.
- Preserve native Lighthouse 13.6.0 scores, LCP and custom audit counts (31 Basic / 40 Advanced).

## 0.12.0 — 2026-12-10

- Discover explicitly declared RSS and Atom feeds in initial HTML, resolve relative URLs, identify duplicates and separate external destinations.
- Inspect up to four same-origin feed URLs in Advanced CLI after Lighthouse measurement, with bounded HTTP requests, redirects, time, size and gzip decoding.
- Inspect RSS 2.0 and Atom 1.0 XML structure, repeated identifiers and declared publication/update dates separately. Flag future and uninterpreted dates; no universal freshness threshold or AI citation prediction.
- Report evidence in bilingual HTML and JSON; Basic remains discovery-only. Add 14 unit tests and CLI integration coverage.
- No changes to native Lighthouse scores, LCP or custom audit counts (31 Basic / 40 Advanced).

## 0.11.0 — 2026-12-10

- Compare named declarative WebMCP forms between initial HTML and observed Lighthouse Inputs on the same navigation.
- Report missing evidence, ambiguous names and differences without repeating native registered-tools, form-coverage or schema-validity audits.
- Add an escaped, bilingual HTML appendix and JSON observation, including frame-distribution context; security annotations are not collected by Lighthouse 13.6.0.
- Add ten unit tests and CLI integration assertions. No tool execution, extra requests, changes to native scores or changes to custom audit counts (31 Basic / 40 Advanced).

## 0.10.0 — 2026-12-10

- Strengthen editorial date diagnostics with calendar validation, explicit timezone handling and comparison only between compatible date precisions.
- Extend GEO entity linking with declared JSON-LD citation/isBasedOn provenance and explicit HTML cite, q[cite] and blockquote[cite] evidence.
- Distinguish declared source URLs, textual citations, inline source objects and unique local references; ambiguous or unsupported contexts remain unverified.
- Extend identity diagnostics with sameAs URL evidence and shared Person/Organization identifiers for manual review.
- Keep optional fields optional, avoid remote source requests or authority predictions, and bound evidence collection.
- Add 32 bilingual regression tests across the four GEO changes. Synchronize documentation and coverage policy. Counts remain 31 Basic and 40 Advanced; native Lighthouse scores and LCP unchanged.

## 0.9.0 — 2026-12-10

- Add a dedicated AEO category with three informational audits for explicit question sections, FAQPage pairs and QAPage accepted/suggested answers.
- Compare declared answers with unambiguous local sections in initial HTML. Missing correspondence is unverified, not proof of inconsistency; no mandatory FAQ or predictive score.
- Integrate bilingual HTML/JSON findings, category ownership, documentation and tests in Basic and Advanced. Counts: 31 Basic and 40 Advanced. Native Lighthouse scores and collection unchanged.

## 0.8.2 — 2026-12-10

- Declare an exhaustive bilingual registry of 37 active custom audits with unique concept keys, single category ownership, mode, native references, scope and category weights.
- Compare all native category memberships and weights against a reviewed Lighthouse 13.6.0 snapshot; require explicit review for future version changes.
- Exclude canonical HTTP consistency from the custom category score: native canonical already uses HTTP Link headers. Keep initial HTML evidence.
- Expose the reviewed policy and Lighthouse version match in normalized findings; retain historical IDs and flag unregistered ones.
- Test registry completeness, uniqueness, bilingual documentation, and native coverage drift. Counts remain 28 Basic and 37 Advanced.

## 0.8.1 — 2026-12-10

- Narrow llms.txt diagnostics to resolved link destinations, duplicate destinations and additional heading-placement evidence using the native artifact; no extra network requests.
- Remove alt checks from GEO multimodal diagnostics; native Accessibility owns alternative text.
- Make Googlebot-specific indexability evidence unscored; native SEO owns overall indexability and HTTP status.
- Restrict the GEO Google access summary to the robots.txt/noindex interaction and limits of evidence.
- Reference native Agentic Browsing audits in normalized findings without counting them as custom checks. Keep 28 Basic and 37 Advanced custom audits.
- Extend bilingual coverage policy and regression tests.

## 0.8.0 — 2026-12-10

- Retire six overlapping or reference-only custom reports while preserving legacy rule implementations and historical IDs.
- Enable native Accessibility and Agentic Browsing, including WebMCP, in both configurations without altering native scores.
- Keep partially overlapping canonical, hreflang and indexability details outside the custom category score.
- Add reviewed coverage policy and regression tests; 28 Basic and 37 Advanced custom audits remain.
- AEO, additional GEO diagnostics and advanced WebMCP remain subsequent milestones.

## 0.7.1 — 2026-12-01

Hardening of sitemap collection for external integrations. Behavior change: an audit now sends at most 12 requests and follows at most 50 `Sitemap:` declarations from robots.txt; files beyond these caps are reported as "Unverified" (REQUEST_LIMIT), never as missing.

- Cap requests per audit at 12. Every request counts: 404s, errors, each redirect and llms.txt. In 0.7.0, only the time budget bounded them: 3,000 dead `Sitemap:` lines produced 3,002 requests in under a second. The Scope row states the cap.
- Read at most 50 `Sitemap:` declarations from robots.txt, followed by an "… and N more" row. Unread declarations count among known files.
- Close the connection on any early stop. On the gzip path, a stalled server kept the socket open for several seconds; the body reader is now cancelled directly, even with a read pending.
- Cap the size of an XML node (text, comment, CDATA, processing instruction, name or attributes) at 256 Ki characters: XML_NODE_TOO_LARGE, analysis stopped, "Unverified". A 50 MB text node or comment used to stay in memory; it now stops after about 320 KB read. Reject a DOCTYPE as soon as it opens: a huge DOCTYPE cut by the size limit was misreported as an unsupported root.
- Stop parsing after 50,001 entries: the Google finding (TOO_MANY_ENTRIES) is certain, the rest is neither parsed nor downloaded, and the file is marked as partially read. 50 MB of minimal entries took 20.4 s of CPU, now 0.8 s (`npm run measure:sitemaps`). A file over both Google limits now reports TOO_MANY_ENTRIES only.
- Fix `--crawl`, which crashed on `inspection.entries`: each URL sitemap keeps a sample of at most 64 URLs spread over the whole file. The crawl User-Agent now follows package.json (it still said 0.6.0).
- Report wording: "split the sitemap" for Google limits, with a specific fix for each Google code; an "Expected" text consistent with "Error"; no more `url:?` or "Missing — — 0 entries"; correct plurals; thin no-break space as the French thousands separator. Page presence counts URL sitemaps apart from indexes, and a partially read file leaves it "Unverified". A cut table no longer claims that per-code totals remain exact.
- Docs: `CHROME_NO_SANDBOX=1` when the container runs as root; `npm test` quotes its pattern so Node expands it (same form under Node 22, e.g. `node --test "tests/*.test.mjs"`).

## 0.7.0 — 2026-11-30

Behavior change: sitemaps are now checked against Google's limits (50,000 entries and 50 MB, i.e. 52,428,800 bytes, uncompressed per file) instead of a 2 MiB tool limit. Files previously reported as "Unverified" (TOOL_SIZE_LIMIT) are now read and analyzed. Exceeding a Google limit is reported as an Error (GOOGLE_SIZE_LIMIT, TOO_MANY_ENTRIES), not as a tool limit.

- Stream sitemaps chunk by chunk into the XML parser, including gzip, without holding the file in memory. Entries are counted, not kept. Compressed (download) and uncompressed bytes are bounded separately. A gzip download over the transfer bound remains TOOL_SIZE_LIMIT. Measured with `npm run measure:sitemaps`.
- Replace the 8 s per-file timeout with a 60 s global budget for sitemap collection (TIME_BUDGET) and a 15 s inactivity timeout per request. Read up to 2 files in parallel. Only files actually read count toward the 6-file quota: a 404 no longer uses a slot.
- In a sitemap index, read first the child sitemaps whose URL matches the audited page path. Report absence as "not found in the N files read out of M known".
- Compare the audited page after normalizing host case, default port and percent-encoding. A protocol, www or trailing-slash variant is reported separately, since Google treats it as another URL.
- Report a sitemap on another host declared in robots.txt as accepted by Google but not checked for security reasons. It is still never downloaded.
- New Google checks: `<loc>` longer than 2,048 characters, URL outside the sitemap host, non-UTF-8 encoding, lastmod in the future, sitemap index nested in an index, and ignored changefreq/priority (information only).
- Report tables show at most 5 examples per issue code, followed by an exact "and N more" row. The 200-row warning states the real total.
- The User-Agent version follows package.json instead of a fixed 0.3.

## 0.6.0 — 2026-11-13

- Keep GEO sampling and scroll listeners off the measured navigation. Advanced shows the native Lighthouse Performance category and its original scoring weights.
- Gather the HTML, JSON-LD, DOM fields and browser LCP candidates on a separate diagnostic load after the trace ends. The SVG identifies this load and shows the native LCP separately. An unavailable diagnostic leaves the first measurement intact.
- Surface field coverage, unobserved fields and key content delays at the top of the bilingual timeline.

## 0.5.0 — 2026-11-12

- Add the bilingual, unscored GEO field timeline in Advanced mode. The CLI embeds the interactive SVG in the HTML report and exports it as `audit.geo-timeline.svg`.
- Share the parsed document across audit rules and advanced diagnostics. Stop reading crawl responses as soon as the HTML byte budget is exceeded.

## 0.4.1 — 2026-11-11

- Upgrade to Lighthouse 13.6.0. Recognize robots.txt License metadata and report 429 responses as rate-limited in French and English. Avoid refetching a rate-limited robots.txt.

## 0.4.0 — 2026-11-11

- Include the native LCP and a bilingual, unscored early-scroll timeline in Advanced mode.
- Cross-check a bounded sitemap sample, HTTP, canonical and Googlebot directives on first use.
- Inspect category pagination and optional page-intent profiles. Compare two saved crawl reports when requested.

## 0.3.0 — 2026-11-10

- Google indexability is scored once. GEO retains the existing audit ID as a reference and scores snippet restrictions. Historical scores use different weights.
- Document titles exclude SVG titles. Missing or empty titles/descriptions defer to native checks. Duplicate declarations retain page-level evidence.
- FR/EN status icons accompany textual priorities. The JSON retains original codes and records related native audits.
- The optional crawl provides an HTML summary and JSON evidence for canonical targets, noindex, redirects, hreflang returns, broken destinations and repeated metadata.
- The advanced profile reuses the native llms.txt artifact and checks visible prices when a single identified offer supplies comparable values.

## 0.2.0 — 2026-10-01

### Added

- Optional bounded same-origin crawl, capped at 20 pages and depth 3.
- Internal broken-link validation for pages actually fetched by the bounded crawl.
- Same-origin canonical target HTTP validation and redirect diagnostics.
- Same-origin reciprocal hreflang validation.
- Cross-page content-similarity diagnostics using local word shingles and Jaccard similarity.
- Cross-page JSON-LD entity consistency checks for repeated `@id` declarations.
- Central AI crawler catalog with documented purpose, robots behavior and visibility impact.
- Expanded `geo-robots-access` matrix separating Search, grounding, training and user-triggered fetches.
- GEO entity identity and JSON-LD relationship diagnostics.
- Article author/publisher consistency diagnostics.
- Editorial date syntax and ordering checks.
- Multimodal readiness diagnostics for images, videos, `ImageObject` and `VideoObject`.
- Main-content readiness diagnostics.
- Agentic-readiness diagnostics for accessible interactive controls.
- Bing/Copilot grounding directive diagnostics.
- Explicit GEO coverage groups in `audit.findings.json`.
- `audit.site.json` for optional bounded cross-page diagnostics.
- Automated generation/versioning of translated sources and audit catalogs in CI.

### Changed

- GEO score remains limited to verifiable technical prerequisites; new entity, media, crawler-policy and agentic checks are informational or manual.
- Advanced mode now contains 41 custom SEO/GEO audits; Basic mode contains 34.
- AI crawler policy no longer conflates search visibility with model-training preferences.
- GEO content review now focuses on non-commodity value, useful expertise/experience, verifiable facts and relevant sourcing without arbitrary word-count or FAQ requirements.
- Project packages and CLI version bumped to `0.2.0`.

### Notes

- A content-similarity value is a review aid, not a Google/Bing penalty threshold.
- Blocking training crawlers such as GPTBot or ClaudeBot is not treated as a GEO score penalty.
- `llms.txt` remains optional and outside the score.
- Actual indexing, selected canonical status and real crawler access still require external evidence such as Search Console, Bing Webmaster Tools, WAF/CDN logs or provider APIs.

## 0.1.0

Initial functional release with bilingual SEO/GEO Lighthouse audits, advanced robots/sitemap/llms.txt collection, rendered-content diagnostics, CLI support and normalized JSON findings.
