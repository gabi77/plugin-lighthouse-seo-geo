# RSS and Atom — feed discovery (v0.12.0)

[Français](feeds.md)

The complementary GEO diagnostic identifies initial HTML syndication declarations: link elements with an alternate rel token and application/rss+xml or application/atom+xml type. It resolves URLs against the first base element, retains the first declaration per format and URL, and distinguishes same-origin from external destinations. It does not guess paths or download feeds.

The CLI reports `feedDiscovery` in `audit.findings.json` in Basic and Advanced, outside scores and audit counts.

- `discovered`: one or more declared HTTP(S) destinations, without remote verification.
- `not-declared`: no recognized declaration in the inspected initial HTML.
- `partial`: at least one unusable declaration.
- `unverified`: unavailable collection or reached limit; no negative conclusion.

Duplicate and unusable declaration counts are informational. URLs with credentials are excluded. Fragments are ignored for deduplication. Limits: 5 million HTML characters, 100,000 nodes, 50 declarations, 4,096 characters per URL and 256 per title. Feeds are optional; their presence proves neither availability, freshness nor AI-agent use. HTTP checks and XML inspection are outside this first tranche.

Reference: [HTML Living Standard — alternate](https://html.spec.whatwg.org/multipage/links.html#link-type-alternate).
