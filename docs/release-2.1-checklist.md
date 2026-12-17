# 2.1.0 release gate

This checklist must be completed against the combined main branch before merging the version bump.

- [ ] Merge and validate PRs #71–77 individually; resolve any CI failures.
- [ ] Update and validate the combined regression PR #78; merge only after full CI succeeds.
- [ ] Update the release branch from main, preserving all integrated changes.
- [ ] Verify all five manifests and lockfile entries, the CLI version, metadata and isolated packed-package tests.
- [ ] Run the repeated browser benchmark against v2.0.0 on the combined revision; record results and limitations. Do not claim unmeasured speedups.
- [ ] Review French and English documentation and finalize the changelog with actual integrated changes and release date. Keep the existing schema versions unless a verified contract change requires otherwise.
- [ ] Review dependency/security findings and native audit ownership, scoring, LCP isolation, and report parity.
- [ ] Confirm full release PR CI succeeds; remove draft status only when all gates are satisfied.
- [ ] After merge, verify main CI, the annotated v2.1.0 tag and published GitHub release. No npm registry publication is implied.

This branch is preparatory. It is not a validated or published release.
