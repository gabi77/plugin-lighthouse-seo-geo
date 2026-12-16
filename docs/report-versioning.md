# Versionnement du rapport / Report versioning

> Current contract: see the consolidated migration guides [FR](migration-2.0.md) / [EN](migration-2.0.en.md). The sections below record historical development milestones; statements about earlier limitations are superseded by later sections. The installed Core manifest supplies the plugin version.

The CLI JSON export and the result returned by auditUrl expose a top-level seoGeo object with pluginVersion (root package manifest), schemaVersion (semantic version of this metadata contract), and mode (basic or advanced). Native lighthouseVersion is unchanged.

Les rapports historiques sans seoGeo restent des rapports non versionnés : ne pas leur attribuer automatiquement un mode ou une version. Le consommateur doit gérer explicitement leur format historique.

The metadata addition is backward-compatible for consumers accepting additional properties. A breaking contract change requires a schema major increment and a migration guide. Additive optional fields require a schema minor increment; corrections to the contract require a patch increment. Plugin releases follow SemVer independently.

Scope: this initial implementation covers auditUrl and its JSON export. Direct use of the Lighthouse plugin/configuration and the LHR embedded in HTML do not yet expose these metadata. The existing findings JSON schemaVersion is independent and unchanged. No release version is bumped in this branch.

## Schema 1.1.0

The CLI LHR adds actionLevel (fix, review, unverifiable, info, pass) and coverage to registered custom audits and their detail rows, plus relatedNativeAudits on each custom audit. Coverage values are observed, partial, unavailable, notApplicable or unspecified; observed means local evidence only, not complete external verification. Unknown row priority codes are informational. Audit actions are aggregated from row priorities and native scoreDisplayMode; coverage does not change numeric scores. Native audits are untouched. Existing priority and display fields remain available.

This increment does not yet distinguish inherently external verification from incomplete collection, nor change HTML or direct plugin output. The audit status contract and AEO structured evidence remain follow-up work.

## Schema 2.0.0 — migration

AEO evidence rows now expose question, answer, answerExcerpt (up to 240 Unicode code points plus ellipsis), sourceType, matchType, property and selector. Selectors identify the parsed initial document, not necessarily the rendered DOM. Summary and unavailable rows may omit question fields. FAQPage matching pairs are no longer repeated individually; a summary row with matchedCount replaces them. Consumers must read the question-sections audit for initial HTML passages and must not assume one FAQ row per declared pair. This intentional cardinality change requires a major schema version and a major plugin release if distributed as a breaking change.

Google indexing/citation is external-only coverage, not an actionable missing observation. The row carries coverageReason=external-only and actionLevel=info; the audit retains partial coverage. Genuine incomplete collection can still require verification. Existing native scores are unchanged. This branch does not bump the package version or change HTML/direct Lighthouse report metadata.

## data-nosnippet evidence

The owner audit geo-snippet-controls now returns directive, tagName, selector, line, textExcerpt (up to 240 Unicode code points) and excerptTruncated. The excerpt is plain text from initial HTML, not a rendered visibility claim; empty strings mean no extracted text. The Bing audit refers to the owner via relatedAuditId and elementCount instead of repeating each block. This is a report cardinality change relative to earlier schemas; consumers should resolve the reference. Excerpts are included in exported audit evidence and should be handled as page content, not instructions.

## CLI report synchronization and AEO score

The CLI regenerates the HTML report from the enriched LHR before adding the existing visual diagnostics. Its embedded result and the JSON export therefore use the same metadata and structured evidence. AEO categories with a nonempty list of exclusively zero-weight audit references have a null score rather than a misleading zero. This does not change native category scores or audit references. Direct Lighthouse plugin/configuration use without the CLI postprocessor remains outside this guarantee. These changes correct the existing schema 3.0.0 behavior without introducing new fields.

## Schema 3.1.0 — retired audit migration

CLI LHR metadata now exposes seoGeo.retiredAudits, a map keyed by historical audit ID. Each entry has status=deprecated, score=null, scoreDisplayMode=notApplicable, replacementAuditIds, availableReplacementAuditIds and reason. Replacement availability reflects actual audit IDs in the report, not a verification claim. These aliases are migration metadata only: they are not added to lhr.audits, do not execute, and do not participate in category weights or findings counts. Consumers should check this registry when a historical ID is missing and resolve the available replacement IDs. Keep this compatibility registry through the next major plugin release; review removal in a later major release. Direct Lighthouse use remains outside this CLI contract.

## Schema 3.2.0 — structured indexability evidence

The supplemental seo-indexability-details rows expose agent, directiveTokens, origin, noindex, nofollow and relatedNativeAudit. These booleans describe only the individual observed declaration, not actual indexing or a replacement for the native is-crawlable result. Generic declarations are included when Googlebot-specific evidence exists; other crawler-specific declarations are excluded. The audit remains unscored and notApplicable when only generic evidence is present. Comma-separated directives without spaces and separate scoped HTTP header fields are covered by bilingual regression tests. The native audit remains the source of the overall crawlability result, not a guarantee of actual Google indexing.

## Machine-readable schema

The [JSON Schema 3.2.0](schemas/lhr-seo-geo-3.2.0.schema.json) uses Draft 2020-12 and validates the CLI LHR extension only. Native Lighthouse fields and additional fields are deliberately permitted; optional evidence depends on audit applicability. Historical reports without this extension require their own migration handling. CI validates real integration exports in both modes and locales, and rejects deliberately malformed versions, modes and action levels. To run locally: npm run test:integration, then install jsonschema==4.23.0 in a Python virtual environment and run python scripts/validate-report-schema.py. The independent findings export is not covered by this schema. This documents the existing contract without a schema or package version increment.

## Findings alignment

The independent audit.findings.json export retains its numeric schemaVersion 1. When generated from an enriched LHR, it additionally carries the same seoGeo metadata (including retiredAudits), and each finding audit exposes the original actionLevel and coverage. The findings array preserves structured LHR detail rows. relatedNativeAudits retains its existing object representation with availability, score and mode; the identifiers come from the enriched LHR when present. Stable coverage takes precedence over localized display text when calculating the historical status labels. Legacy inputs retain their previous fallback behavior; no plugin version or mode is inferred for an unversioned report. This is an additive change to the findings shape, with a correction to status interpretation when explicit coverage exists. Native scores and the LHR schema version are unchanged.

## Shared element evidence

Node-based SEO and GEO rule rows now carry tagName, selector and line where a parsed initial HTML element is available. The existing display label is preserved. AEO and data-nosnippet share the same structural selector helper. Selectors identify the parsed initial document, not the live rendered DOM; non-element or aggregate evidence may omit these fields. This is additive within the existing optional evidence contract. Detailed JSON-LD path and aggregate diagnostics are not comprehensively migrated by this change.

## Translation quality gate

CI runs node scripts/build-translations.js --strict before the normal build. The check inventories untranslated French-looking string literals and template fragments in generated core and gatherer sources, reporting file and line numbers. It does not inspect arbitrary page content, and is a heuristic rather than proof of complete translation: unaccented French and messages outside the generator require separate review. The remaining detected Entity label has been translated. Existing French/English regression tests and generated-source consistency checks remain in place.

## Public enrichment API for direct Lighthouse consumers

The installed lighthouse-seo-geo-core package exports attachReportMetadata, pluginVersion and schemaVersion from its public entry point and report-metadata.js. CLI scripts re-export the same implementation. The installed Core package manifest supplies pluginVersion; workspace release versions must remain synchronized. Consumers explicitly supply basic or advanced mode rather than inferring it from the audit list.

```js
import lighthouse, {generateReport} from 'lighthouse';
import {attachReportMetadata} from 'lighthouse-seo-geo-core';
const result = await lighthouse(url, flags, config);
if (!result || result.lhr.runtimeError) throw new Error('Lighthouse audit failed');
attachReportMetadata(result.lhr, 'advanced');
const json = JSON.stringify(result.lhr, null, 2);
const html = generateReport(result.lhr, 'html');
```

This explicit, in-place, idempotent postprocessor does not launch Chrome or make additional network requests. Direct Lighthouse usage without calling it still does not inject top-level seoGeo metadata automatically. Previously serialized reports must be regenerated from the enriched LHR. The CLI-specific visual appendices and additional collection remain separate. Existing schema 3.2.0 is unchanged.

## Findings JSON Schema

The [Findings 1 schema](schemas/findings-1.schema.json) validates enriched CLI exports produced with LHR schema 3.2.0. It is intentionally not a validator for historical unversioned Findings files. Shared definitions are checked against the LHR schema in CI; both contracts allow additional fields. The existing Python validation script checks each real LHR/Findings pair for identical metadata, audit membership, absence of duplicate IDs, status counts, structured evidence, action levels, coverage, display modes and native reference availability/scores. Invalid action levels and missing metadata are rejected. The independent numeric Findings schemaVersion remains 1; consumers must inspect seoGeo.schemaVersion for the enrichment contract. No runtime dependency or release version change.

## Document lookup optimization

The initial parsed document indexes tag names and unique JSON-LD definitions during model construction. Ambiguous IDs remain unresolved; local values retain precedence. Structural selectors cache sibling positions in weak maps for immutable parsed documents. all(tag) still returns a fresh array. The model assumes no mutation of the parsed tree or JSON-LD after construction. The standalone benchmark (node --expose-gc scripts/benchmark-document.js /path/to/reference-checkout) compares isolated Node processes at three document sizes and verifies equivalent lookup output via SHA-256. It measures elapsed time and process maximum RSS, not browser memory or measured Core Web Vitals. No performance gain is asserted until measurements are collected.

## AEO extraction reuse

The three AEO audits share question section extraction through a WeakMap keyed by the immutable document model. The cache returns independent copies so callers cannot mutate shared evidence. The model cache already invalidates on changed HTML or final URL. FAQPage and QAPage comparisons index normalized question text while preserving ambiguous matches and explicit section overrides. The existing collection limits and report fields are unchanged. This reduces repeated extraction work; end-to-end time and memory gains still require measurement.

## Single HTML rendering

The CLI requests only JSON output from Lighthouse 13.8.0 and generates HTML once after attaching the public enrichment metadata. The return value of auditUrl still exposes report as [HTML, JSON]; both strings match the written files, including custom HTML panels. Lighthouse still serializes its initial JSON output, which is replaced with the enriched JSON: this change does not claim to eliminate that serialization. No private Lighthouse API is used. Integration tests assert returned reports equal the disk exports and the JSON equals the serialized enriched LHR in both modes and locales. Wall-clock and peak RSS improvements require comparative measurements.

## Comparative performance workflow

The Comparative performance benchmarks workflow compares separate candidate and reference checkouts with Node 22 on the same runner. The default reference is commit 216a0caa7454a0ca6a98aaaed89d01ce424a6167, after structural selectors were introduced and before the indexing optimizations. This is not the original v1.0.0 tag, which may lack the evidence API required by the microbenchmark. Pull requests changing benchmark scripts or the workflow run the document microbenchmark; manual dispatch can also run the existing full Chrome audit benchmark. Artifacts retain revision/environment information and JSON measurements for 30 days. Document digests enforce equivalent lookup outputs; full browser tests validate the candidate's functional invariants. Timings and Node RSS are observations, not hard thresholds or Chrome memory measurements. The browser benchmark currently uses one cold process per fixture/mode/revision, so repeated manual runs are recommended before interpreting small differences. No numerical improvement is claimed without actual results.

## Explicit cross-audit evidence references

Rows with an explicit relatedAuditId now expose evidenceReference with auditId, available (the referenced audit exists) and evidenceAvailable (at least one non-reference row with the same directive is exported). This allows consumers to avoid repeating data-nosnippet excerpts and to distinguish a missing source audit from missing or truncated evidence. It does not certify complete source coverage. Original rows, counts, scores and localized labels remain unchanged. No heuristic merging of unrelated rows is performed. The field is optional in both JSON schemas.

## Observed document benchmark (PR 56)

GitHub Actions run 49744711255, reference 216a0caa7454a0ca6a98aaaed89d01ce424a6167, candidate 7feedc8ad06a7db3cc561673cf025c7a8147d1e3. Median milliseconds (reference/candidate): 100 blocks 25.28/10.00; 1000 blocks 755.23/79.13; 5000 blocks 16898.89/186.36. All three lookup output digests matched. Node peak RSS KiB reference/candidate: 63844/62328, 95252/77856, 117580/116384. Synthetic document processing only, not full audit latency or Chrome memory.

## Full browser comparative validation

Benchmark-related pull requests now run the full Chrome comparison in addition to the document microbenchmark. The six fixture/mode combinations alternate candidate/reference order to reduce systematic first-run bias. Both revisions must finish without audit execution or runtime errors, use the same Lighthouse version and expose the same custom audit count. Candidate-specific functional assertions remain. Manual dispatch retains the option to skip Chrome. Results are one cold Node process per revision and scenario, not statistically robust estimates of small differences. Peak RSS excludes Chrome. Native performance measurements are not asserted equal because browser timing varies. No timing threshold is imposed on shared runners.

## Bounded snippet extraction

The data-nosnippet evidence extractor now traverses text incrementally, preserves the existing whitespace normalization, excluded child tags and Unicode code-point limit, and stops when the first extra normalized character proves truncation. It no longer constructs the complete normalized subtree string or a complete character array. The parsed HTML and full body text still exist elsewhere in the model. Whitespace-only suffixes may require traversal to determine whether truncation is necessary. Bilingual regression tests compare the old and new results and verify early termination. No report schema change.

## Observed full browser benchmark (PR 58)

GitHub Actions run 49748248586: all twelve audits completed with no execution errors. Reference/candidate milliseconds: generic basic 16854/21413, generic advanced 32437/32275, product basic 17805/17653, product advanced 33457/33515, article basic 17898/17706, article advanced 33097/33323. Reference/candidate Node peak RSS KiB: 214540/214536, 239880/224456, 223040/213484, 246876/232432, 220476/213768, 244364/246608. Generic Basic was 27.1% slower in this single sample and warrants repeated measurement; the other five time differences were about 1.1% or less. This is not a demonstrated global speedup and excludes Chrome memory.

## Optional phase timing

Call auditUrl(url, {measurePhases:true}) to obtain result.phaseTiming (schemaVersion 1, totalMs, ordered phases with name and elapsedMs). Timing is disabled by default and is returned separately from the LHR and Findings files. Measurements use a monotonic wall clock, including Chrome launch/shutdown and report writes. The lighthouse phase includes native audits, plugin audits and integrated collection; this instrumentation does not isolate individual SEO/GEO/AEO audits or CPU time. The browser benchmark records phaseTiming where supported; older reference checkouts return null. Some HTML panel generation is included in adjacent export phases. No scoring or report schema changes.

## Lighthouse internal timings

The comparative benchmark now preserves valid entries from the native LHR timing.entries array for both revisions and labels recognized lh:audit:<id> entries with their registered SEO, GEO, AEO or performance owner. Missing timing entries are explicitly unavailable. Entries can be nested or overlap: durations must not be summed as an exclusive wall-clock breakdown. Classification depends on actual timing labels produced by the installed Lighthouse version; unmatched entries remain available in the raw list. No report schema, audit score or collection timeout changes.

## Phase observations (PR 60)

GitHub Actions run 49757219783, candidate phase measurements: generic Basic Chrome launch 5064 ms, Lighthouse 18563 ms; all other Chrome launches 529–531 ms. Lighthouse Basic 18563–19016 ms, Advanced 33943–34674 ms. Report generation 3–4 ms on these fixtures. The slow first launch plausibly explains much of the generic Basic difference, but reference phase timing is unavailable and single samples do not establish causality. Prioritize investigation of Lighthouse integrated collection and repeat measurements before changing collection budgets or audit behavior.

## Rendered DOM snapshot reuse

SeoGeoPage reuses the initial synchronous query results for JSON-LD script count and Product/Offer microdata scopes, and reads each visible question heading's innerText once. Existing visibility checks, collection caps, entity filtering and network policies are unchanged. TimelineDiagnostic retains its separate isolated navigation and eight-second field observation window to preserve late-content and LCP evidence.

## Observed Lighthouse internal timings (PR 61)

GitHub Actions run 49759466746 exposed 35 Basic and 40 Advanced custom audit timing labels per fixture. TimelineDiagnostic took 8183–8208 ms in Advanced mode; configuration took roughly 2.4–2.65 s; all auditing took roughly 1.18–1.65 s. Gather and audit timings may overlap their nested entries. These measurements do not justify shortening the timeline observation window. DOM snapshot reuse is a small local optimization whose gain remains unmeasured.

## Network request deduplication

Sitemap scheduling uses fragment-free HTTP request keys, preserving query strings, origin boundaries and the original robots.txt declarations. Redirect traversal for site files and feeds stops before repeating a previously visited request URL within the same chain, reporting the existing redirect-limit state rather than a verified absence. Request counts reflect actual attempts. No cross-audit persistent cache, cross-origin fetching, timeout reduction or 429 retries are introduced. Separate redirect chains may still converge on the same destination; this change does not globally merge them because their redirect and evidence context can differ.

## Bilingual dictionary hardening

The English dictionary is checked for nonempty source and target strings. Collector-owned reason translation uses own dictionary properties only; unknown reasons are preserved and page evidence is not translated. ICU regression coverage includes larger plural counts in both languages. These checks complement the strict generated-source translation gate; they do not establish that every runtime message or translation is linguistically correct. No scoring or schema changes.

## Evidence reference presentation

The Bing data-nosnippet reference row now exposes its element count and localized source guidance in the existing observation and correction table columns during LHR enrichment. Detailed excerpts remain owned by geo-snippet-controls. Missing source evidence is explicitly described as unavailable, not absent from the page. This preserves the JSON/HTML contract, audit membership, scores and structured reference fields. It is an explicit single-concept presentation improvement, not a heuristic filter of native audit results.

## Final report regression gate

The existing six Chrome integration scenarios now check the exact custom audit ID set for each mode, unique category ownership and declared weights, and the native audit references and weights of every enabled native category against Lighthouse defaultConfig. A real data-nosnippet fixture verifies owner excerpts, reference counts, availability and bilingual source guidance in the enriched LHR, without copying excerpts into the Bing reference. Existing HTML/JSON/Findings consistency checks remain. These checks cover controlled fixtures, not every public website; they do not assert identical browser performance measurements across runs. Release versions are unchanged.
