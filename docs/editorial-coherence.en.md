# GEO — Cross-page editorial coherence (v0.13.0)

[Français](editorial-coherence.md)

The existing crawl retains internal-link, canonical, hreflang, metadata and similarity checks. Identity comparison is enhanced without additional requests. Only declarations with recognized Schema.org context and explicit resolved HTTP(S) identifiers are compared across distinct final URLs. Objects without usable identifiers or with uninterpreted contexts are not evidence of inconsistency.

For a shared @id the report identifies name differences, disjoint types (excluding a simple Organization/LocalBusiness pair), Person/Organization references, disjoint sameAs profiles and disjoint author/publisher references for Article, NewsArticle or BlogPosting. Editorial reference sets must be complete and explicit to be compared. Missing fields, overlapping profiles and complementary types do not by themselves establish a difference.

These observations warrant review, not confirmed error status. Translations, co-authors, complementary types and different profiles may be legitimate. Per-page evidence is retained in entityConflicts and coverage in editorialEntityCoverage. The entities inventory is now restricted to comparable entities. Limits: 200 declarations per page, 50 references per property, 2,048 characters per value and 20,000 pair comparisons per crawl. Collection and comparison limits are explicit; no negative finding proves site-wide consistency.

Both audit.site.json and audit.site.html are enriched, including HTML presentation of existing content similarity findings. No extra scoring or native Lighthouse audit changes. The crawl remains optional and bounded by existing parameters.

## Technical relationships and history

`siteRelations` complements existing diagnostics: chains of at least two canonical edges are followed only within the observed final-URL graph. Cycles, self-terminal canonicals, external destinations, ambiguous declarations and unverified continuations are distinguished. HTTP redirects are not canonical edges. Direct target diagnostics remain in `canonicalChecks`.

Hreflang assignments are compared for observed pages that explicitly reference each other: multiple targets for one language or differing assignments within a reciprocal group warrant review. Missing return links remain in the existing diagnostic. Language codes are compared case-insensitively; syntax is not revalidated. Limits: 100 alternate declarations per page and 200 findings per family; limits and contradictory observations are explicit.

The `--baseline` comparison now includes title, description and hreflang for successful HTML observations with the same final URL. Ordering of canonical/hreflang sets does not count as a change. Older reports without page data remain compatible, but metadata comparison is unavailable.

## RSS/Atom, sitemap and crawl correspondence

Feed inspection retains up to 100 absolute HTTP(S) content URLs per feed (RSS link or Atom HTML alternate). Relative URLs, enclosure links and non-URL identifiers are not interpreted as page URLs. Fragments are ignored and credentials excluded. `feedCoverage` reuses only inspected feeds, sampled sitemap URLs and already crawled pages. Positive correspondence is local evidence; absence from a sample remains unverified. No new request or crawl budget expansion.
