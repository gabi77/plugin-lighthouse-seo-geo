# Complementary evidence — Basic and Advanced

[Français](advanced-evidence.md)

Basic exposes 35 custom audits, including four robots.txt/llms.txt diagnostics reusing native artifacts. The standalone packages retain 31 rules. Advanced exposes 40 audits, public file collection, sitemaps and the isolated timeline replay. New diagnostics are unscored CLI evidence in `audit.findings.json` (advancedEvidence) and `audit.report.html`. Native weights are unchanged.

- JSON-LD: compare interpretable properties of unique declarations with identical HTTP(S) @id and recognized Schema.org context. External contexts, missing or duplicate IDs and unsupported values limit conclusions.
- Content availability: exact text matches for explicit name, headline and SKU values in initial HTML and rendered text. No timing or JavaScript causation inference.
- Commerce: rendered and visible values with a unique offer ID; price/currency not already covered by the initial/rendered comparison, Schema.org availability tokens and SKU. Product SKU, visible aggregate rating and review count require a unique explicit Product identifier; differing reverse ProductGroup references warrant review. Individual reviews, unidentified variants and non-comparable values are not interpreted.
- AEO: compare initial FAQPage/QAPage pairs with candidate rendered question sections, without clicking. Text correspondence is not semantic validation or proof that interaction is required.
- Dates: visible explicit time metadata and JSON-LD sharing an identity; correlate feed and sitemap dates only with the audited URL. Publication and update stay separate. Only timezone-qualified instants are compared; dates without times are informational.
- Resources: reuse native Script/XHR/Fetch failures when field disappearance or missing answer correspondence is observed. Co-occurrence does not establish causation.
- WebMCP: declarative form context, destination without parameters, method and explicit Microdata ID. No form/tool execution or security verdict.

Bounds: 100 JSON-LD blocks and 500,000 characters, 2,000 visited objects, depth 64, 100 rows per section, 100 questions/forms/dates. Detected limits produce partial evidence. No full JSON-LD validation, indexing guarantee or AI visibility score.

## Optional HTTP profiles

Advanced CLI supports `--agent-probes`. Public GET requests identify LighthouseSeoGeoAudit and a profile test token; they never claim to be authentic crawlers. One public baseline and at most five search profiles on the same URL, no authentication or followed redirects. Limit 1 MiB per response, 3.5 seconds per request and 12 seconds overall. Disallowed or unknown robots policies are not probed, including the diagnostic's own policy. Stop after protection responses (401, 403, 429, 503). Do not use to circumvent access restrictions. Observations describe the test client and collection point; authentic crawler IP/CDN/WAF logs are still needed.

## Stabilization

`--profile` and `--baseline` are separate from `--output`. Historical reports remain readable; malformed baseline entries are rejected. Crawl pages discard raw HTML and headers after extraction; timeline replay does not retain HTML beyond 5 million characters. The timeline adds SKU, aggregate rating, review count and modification date when explicit evidence exists, without penalizing missing optional data. Text comparison normalizes each document once and examines up to 300 candidate fields, reporting partial coverage when bounded. [Validation and benchmark protocol](stability.en.md).
