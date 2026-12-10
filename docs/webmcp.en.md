# WebMCP — complementary observation (v0.11.0)

Lighthouse 13.8.0 owns registered tool inventory, form coverage and schema validity. The plugin does not reimplement these audits.

The first supplement compares declarative form annotations in initial HTML (`toolname`, `tooldescription`) with native `Inputs.forms` from the same navigation. It appears under `webMcpObservation` in `audit.findings.json`, outside scores and audit counts. A bilingual HTML appendix is also added at the end of `audit.report.html`.

- `initial-only`: name observed only in initial HTML.
- `rendered-only`: name observed only in collected forms.
- `description-different`: different descriptions for a name unique on both sides.
- `partial`: ambiguous correspondence for at least one name.
- `unverified`: missing artifact or collection limit; no comparison of a truncated set.
- `not-applicable`: no named declaration in either collection.

Differences do not establish a WebMCP defect or a JavaScript cause; collection scopes can differ (frames, dynamic DOM, timing). Browser support is reported separately. Correspondence does not guarantee registration or execution. This diagnostic does not export descriptions, execute tools or make extra requests.

Limits: 5 million HTML characters, 100,000 nodes, 100 declarations per collection, 256 characters per name and 4,096 per description. Incomplete annotations belong to native checks. Inert templates are not traversed.

References: [Chrome WebMCP](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/webmcp), [native inventory](https://developer.chrome.com/docs/lighthouse/agentic-browsing/registered-webmcp-tools), [native validity](https://developer.chrome.com/docs/lighthouse/agentic-browsing/webmcp-schema-validity).

## Exposure context

`exposureContext` reports distinct observed frame identifiers in `WebMCP.tools` and tools with no identifiable frame. A distinct frame does not establish a distinct origin or authorization issue. Security annotations are not included in the Lighthouse 13.8.0 artifact and are explicitly marked as not collected. Above 1,000 tools the context remains unverified.

Native 13.8.0 collection deduplicates tools by name and does not fully handle their lifecycle per frame. The frame count is limited to tools retained in the artifact, not every frame on the page.
