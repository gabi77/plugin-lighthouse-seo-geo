# RSS and Atom — feed discovery (v0.12.0)

[Français](feeds.md)

The complementary GEO diagnostic identifies initial HTML syndication declarations: link elements with an alternate rel token and application/rss+xml or application/atom+xml type. It resolves URLs against the first base element, retains the first declaration per format and URL, and distinguishes same-origin from external destinations. It does not guess paths or download feeds.

The CLI reports `feedDiscovery` in `audit.findings.json` in Basic and Advanced, outside scores and audit counts.

- `discovered`: one or more declared HTTP(S) destinations, without remote verification.
- `not-declared`: no recognized declaration in the inspected initial HTML.
- `partial`: at least one unusable declaration.
- `unverified`: unavailable collection or reached limit; no negative conclusion.

Duplicate and unusable declaration counts are informational. URLs with credentials are excluded. Fragments are ignored for deduplication. Limits: 5 million HTML characters, 100,000 nodes, 50 declarations, 4,096 characters per URL and 256 per title. Feeds are optional; their presence proves neither availability, freshness nor AI-agent use. HTTP checks and XML inspection are reserved for Advanced mode.

Reference: [HTML Living Standard — alternate](https://html.spec.whatwg.org/multipage/links.html#link-type-alternate).

## Collection and freshness (Advanced)

After Lighthouse measurement, the CLI checks up to four distinct same-origin URLs, with at most eight requests including redirects, three redirects per URL, a five-second request deadline and a fifteen-second global budget. External destinations are never visited, including redirects. No credentials, cookies or authorization headers are sent. The diagnostic uses the plugin User-Agent.

Reading is limited to 2 MiB received and decompressed, in UTF-8; gzip files are accepted within these limits. The saxes XML parser inspects RSS 2.0 and Atom 1.0 without DTDs or external entity resolution, with at most 2,000 entries, 64 levels and 4,096 characters per field. Interrupted collection does not yield misleading statistics. Inspection is not exhaustive RSS/Atom specification validation.

Identifiers are compared exactly (RSS guid, RSS link fallback, Atom id). RSS and Atom publication dates are distinguished from Atom update dates. Future dates are flagged and excluded from age calculations. Uninterpreted dates are distinct from missing dates. The parser accepts an explicit subset of RFC 822/2822 and RFC 3339 formats without normalizing impossible calendar dates. No universal freshness threshold is imposed.

Results: `feedInspection` in `audit.findings.json` and a bilingual GEO appendix in `audit.report.html`. Basic displays declarations only. No added scoring or promise of AI search visibility.

References: [RSS 2.0](https://www.rssboard.org/rss-specification), [Atom RFC 4287](https://www.rfc-editor.org/rfc/rfc4287), [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339).
