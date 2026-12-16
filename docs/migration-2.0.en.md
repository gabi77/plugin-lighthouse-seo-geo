# Migration from 1.0.0 to 2.0.0 (draft)

This describes the planned 2.0.0 contract, not a published release. Keep a legacy adapter for historical reports.

## Compatibility

Node.js ≥ 22.19 and exactly Lighthouse 13.8.0. The v1.0.0 and current coverage registries have the same 40 active IDs and weights: 35 custom audits in Basic, 40 in Advanced. No SEO weight change between these revisions. Native categories retain ownership of their scores. The all-zero-weight AEO category now has a null score (unscored), not zero.

| Contract | 1.0.0 | Target 2.0.0 |
|---|---|---|
| Plugin version in LHR | absent | seoGeo.pluginVersion |
| LHR contract version | absent | seoGeo.schemaVersion = 3.2.0 |
| Mode | known by caller | seoGeo.mode |
| Findings schemaVersion | 1 | 1 (seoGeo required for enriched contract) |
| Evidence | labels and legacy fields | structured fields and action levels |
| FAQ evidence | pair rows | summary of matches, details of discrepancies |

## External tool integration

Explicitly call attachReportMetadata(lhr, mode), exported by lighthouse-seo-geo-core, after lighthouse(). It enriches the LHR in place and is idempotent. The CLI performs this step and regenerates HTML and JSON automatically. Direct Lighthouse usage without postprocessing does not supply this contract.

```js
import lighthouse, {generateReport} from 'lighthouse';
import {attachReportMetadata} from 'lighthouse-seo-geo-core';

const mode = 'advanced'; // must match the actual configuration
const result = await lighthouse(url, flags, config);
if (!result || result.lhr.runtimeError) throw new Error('Audit failed');
const lhr = attachReportMetadata(result.lhr, mode);
const json = JSON.stringify(lhr, null, 2);
const html = generateReport(lhr, 'html');
```

Direct rendering does not include CLI-specific appendices. Reports without seoGeo remain historical/unenriched; do not infer a version or mode. Validate enriched LHR and Findings with their respective [LHR schema](schemas/lhr-seo-geo-3.2.0.schema.json) and [Findings schema](schemas/findings-1.schema.json). Do not apply these schemas to legacy reports. Handle unknown versions explicitly.

## Presentation and actions

Use actionLevel (fix, review, pass, info, unverifiable) for actions, coverage for verification scope, and scoreDisplayMode for score presentation. Translated labels are not machine keys. Observed local evidence does not guarantee indexing or citation. Row coverage external-only is outside local verification scope, not necessarily a corrective action. A null score is not zero.

Evidence may include question, answer, answerExcerpt, sourceType, matchType, property, selector, tagName, line, jsonLdEntityPath, jsonLdPropertyPath, entityTypes and schemaContextSupported. Fields are optional according to the diagnostic. Selectors identify the parsed initial HTML; line refers to the element or script, not the exact JSON-LD property. JSON-LD paths are internal paths, not a JSONPath compatibility promise. Escape page content before displaying it.

For FAQPage read matchedCount for matches; do not assume one row per pair. For data-nosnippet, geo-snippet-controls owns excerpts (at most 240 Unicode code points); geo-bing-grounding-controls provides a reference and elementCount. evidenceReference.available indicates the source audit exists, evidenceAvailable indicates at least one matching evidence row, not completeness. Avoid repeating excerpts. Native HTML reports do not automatically hide all redundant rows.

relatedNativeAudits contains IDs in LHR and objects {id, available, score, mode} in Findings. Do not add their scores. For indexability, is-crawlable remains the native verdict; agent, directiveTokens, origin, noindex and nofollow describe a local declaration rather than observed indexing.

## Historical IDs

These six audits were already retired before 1.0.0. The new seoGeo.retiredAudits registry does not create synthetic entries in lhr.audits. Each entry has status=deprecated, score=null and scoreDisplayMode=notApplicable. Resolve availableReplacementAuditIds to replacements actually present.

| Historical audit | Replacements |
|---|---|
| seo-language-details | html-has-lang, html-lang-valid |
| seo-link-details | link-text, crawlable-anchors, link-name |
| seo-image-alternatives | image-alt |
| seo-anchor-specificity | link-text |
| geo-agentic-readiness | agent-accessibility-tree, button-name, label, select-name |
| geo-indexability | seo-indexability-details, is-crawlable, http-status-code |

## Pre-deployment validation

- Verify synchronized workspace packages and lockfile; do not release before final validation.
- Test both modes and languages, historical reports, missing references, partial evidence and null scores.
- Run npm ci, npm run build, npm test, npm run test:integration and npm run test:cli, then the Python schema validator.
- Compare active audits by ID, not array index; preserve native results.
- Document benchmarks demonstrate synthetic Core improvements, not a general Chrome speedup. The dynamic timeline window remains unchanged.
- For rollback, retain the producer version and corresponding adapter for each stored report.

See [detailed contract](report-versioning.md) and [Lighthouse compatibility](lighthouse-compatibility.md).
