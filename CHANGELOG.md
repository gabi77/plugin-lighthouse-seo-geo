# Changelog

All notable changes to this project are documented in this file.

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
