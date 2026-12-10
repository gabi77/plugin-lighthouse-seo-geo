# GEO — Cross-page editorial coherence (v0.13.0)

[Français](editorial-coherence.md)

The existing crawl retains internal-link, canonical, hreflang, metadata and similarity checks. Identity comparison is enhanced without additional requests. Only declarations with recognized Schema.org context and explicit resolved HTTP(S) identifiers are compared across distinct final URLs. Objects without usable identifiers or with uninterpreted contexts are not evidence of inconsistency.

For a shared @id the report identifies name differences, disjoint types (excluding a simple Organization/LocalBusiness pair), Person/Organization references, disjoint sameAs profiles and disjoint author/publisher references for Article, NewsArticle or BlogPosting. Editorial reference sets must be complete and explicit to be compared. Missing fields, overlapping profiles and complementary types do not by themselves establish a difference.

These observations warrant review, not confirmed error status. Translations, co-authors, complementary types and different profiles may be legitimate. Per-page evidence is retained in entityConflicts and coverage in editorialEntityCoverage. The entities inventory is now restricted to comparable entities. Limits: 200 declarations per page, 50 references per property, 2,048 characters per value and 20,000 pair comparisons per crawl. Collection and comparison limits are explicit; no negative finding proves site-wide consistency.

Both audit.site.json and audit.site.html are enriched, including HTML presentation of existing content similarity findings. No extra scoring or native Lighthouse audit changes. The crawl remains optional and bounded by existing parameters.
