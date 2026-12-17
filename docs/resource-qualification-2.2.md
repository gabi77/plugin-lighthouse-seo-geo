# Resource qualification — 2.2.0

Reference: v2.1.0, same Node and Chrome versions, same runner and fixture, no real-site load. Run the comparative benchmark with three repetitions per fixture/mode and the opt-in load test. Candidate and reference use the same instrumentation.

- Review all individual samples and medians for elapsed time, Node CPU and maximum RSS.
- Review Linux descendant CPU ticks and sampled aggregate RSS. RSS counts shared pages more than once; sampling can miss transient or reparented children. Parent batch measurements include the runner process and fixture server. These are comparative observations, not exact Chrome CPU time or physical memory.
- Compare two local product audits at concurrency 1 and 2, separately by mode and revision. Do not increase production concurrency based solely on a synthetic test. Concurrent Lighthouse measurements are load diagnostics, not representative isolated performance scores.
- Require successful execution, native Lighthouse version parity, 35/40 custom audit counts, evidence and existing integration assertions. No release claim of savings without actual artifacts.
- Inspect regression and dependency/security results before release; review output compatibility in French and English.

The load test changes no production scheduling or limits. Use workflow artifacts to record actual numbers and limitations.
