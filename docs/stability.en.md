# 1.0.0 stabilization and validation

[Français](stability.md)

Lighthouse 13.8.0 compatibility and 35/40 audits were validated in PRs #33 and #34. Stabilization preserves native audit weights and distinguishes unverified observations from errors.

## Reproduce measurements

With Node.js >=22.19, Chrome/Chromium and dependencies installed in each checkout:

```sh
npm run measure:stability -- --reference /path/to/reference-checkout
npm run measure:stability -- --reference /path/to/reference-checkout --public-smoke
```

CI uses reference commit b9fdb8f, the merge of PR #34. The same local server provides three reproducible pages: generic, product and article. Each revision/page/mode uses a separate Node process. `reports/stability-benchmark.json` records audit wall time, Node process maximum RSS (KiB on Linux), errors and differences from the reference. Chrome process memory is excluded. One observation per combination cannot establish statistically robust improvement; repeat to study variability. No arbitrary performance threshold becomes an SEO verdict.

CI also asserts real browser evidence for aggregate reviews and optional timeline fields. Unit and Chrome/CLI integration tests and bilingual generated-source checks remain required. FR/EN screenshots are generated from integration reports, not mock illustrations.

## Public sites

`--public-smoke` performs sequential Basic audits on three public pages, without site crawling or agent-profile probes. Denials, timeouts and external errors are recorded as unverified, never bypassed. These are not load tests and cannot establish indexing. Reproducible Advanced validation uses local fixtures.

## Release conditions

- Unit tests, Chrome/CLI integration, generated sources and screenshots pass.
- Local benchmark completed and results reviewed; public smoke errors examined.
- Documentation and version numbers synchronized.
- Merge to main after validation; the existing publishing workflow creates the tag and release.

A benchmark protocol is not a measurement result. GitHub Actions artifacts contain the results.
