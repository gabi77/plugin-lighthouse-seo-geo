# Resource profiling / Profilage des ressources — 2.3

This is diagnostic instrumentation, not a performance improvement or a change to production scheduling.

## Run locally

```sh
npm ci
node --test test/resource-memory.test.js test/process-tree-sampler.test.js
node scripts/benchmark-resources.js --repetitions 3
```

The report is written to `reports/resource-profile.json`. GitHub Actions uploads it with the environment metadata. Each repetition rotates the four modes (native-basic, basic, native-advanced, advanced); every run uses a fresh Node worker and Chrome instance on the same local HTML fixture, without public-site load. Native controls use the same selected native categories as the corresponding plugin mode, including performance only in Advanced. Custom gatherers can cause additional native artifact work; the delta includes plugin post-processing and export.

Interpretation:
- KiB to GiB: divide by 1,048,576. Byte values (cgroup and report files) are separate.
- Compare complete PSS samples and their coverage before comparing peaks. RSS sums may count shared pages more than once.
- The PSS breakdown is taken at the same observed peak, not the sum of independent per-process maxima. Descendants include Chrome and any other subprocesses.
- Sampling happens in the parent, so synchronous worker JavaScript does not stop the sampling timer. Sampling and IPC overhead remain; the peak is an observation, not an exact maximum.
- Phase labels identify the last received boundary, not the precise in-flight function. Heap/External/ArrayBuffers are boundary observations, not allocation profiles.
- cgroup v2 memory.current and memory.peak are read-only, scope isolation is not verified, and the lifetime peak may precede the audit. For a true per-audit cgroup peak run the worker in a dedicated fresh cgroup/container with no unrelated workload.
- Compare native and custom mode pairs, not Basic against native Advanced. Do not infer production concurrency from one local fixture.
- The existing RSS benchmark and report contracts remain unchanged. No audit, category, dependency, production flag or package version is changed.

## Next qualification gates / Étapes de qualification

Obtain three successful repetitions per mode with matching Lighthouse versions and 35/40 plugin audits; review full PSS sample coverage, phase boundaries, report sizes and the root/descendant split. Measure a fresh isolated cgroup and representative complex fixtures before setting an absolute memory target. If Node is the dominant contributor, run a separate allocation/heap profile (not in the timing benchmark). If browser descendants dominate, profile the Lighthouse navigation and gatherers. A clean process exit is not proof of absence of orphaned Chrome processes; verify separately before claiming leak fixes.

FR : ce premier lot mesure le coût réel de la chaîne avec et sans plugin. Il ne garantit pas une réduction de mémoire, ne modifie pas les audits ni la concurrence de production et ne confond pas la somme RSS avec la PSS. Le pic cgroup n'est exploitable comme pic par audit qu'avec un environnement dédié.
