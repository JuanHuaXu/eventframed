# Goal 8: Pipeline pressure shifts to publication queueing and durable reclaim

The matched diagnostic replay had 74 rows in the resumed reclaim
window in every race arm. Both policies kept the same mixed-cutoff
readers, staged restart and detached audit configuration.

| Race resumed phase, total ms per arm | Serial control | One-slot pipeline |
| --- | ---: | ---: |
| Seal-triggered publications | 20-21 calls | 20-21 calls |
| Seal publication mutex wait | 43-53 | 123-140 |
| Seal publication view pin/build | 162-171 | 158-162 |
| Seal publication runtime creation | 2.1-2.2 | 2.3 |
| Reclaim wrapper | 638-652 | 751-760 |
| Reclaim pin backoff | 172-178 | 108 |
| Native storage commit (completed delete attempts) | 71-78 | 94-95 |
| SQLite retirement marker (completed delete attempts) | 33-38 | 59-61 |
| Router sweep, all calls in window | 147-181 | 143-166 |
| Runtime close, all sweep calls | 1.1-1.3 | 1.1-2.1 |

The spans include scheduling and lock waits, and some are nested.
For example, reclaim includes native commit and marker work. Completed
native delete-attempt counts were 20-21 in the controls and 20 in
both candidates. Capture-origin publications also spent 0.68-0.78 s
in aggregate waiting for the same publication mutex across 78-82
requests per arm. Those overlapping request durations are not
additional worker occupancy. Runtime close was small in this replay,
and the earlier rise in sweep was not reproduced.

Ordinary serving passed in both waves. Race wave-two on-time Capture
was 56/63 for controls and 63/63 for the pipeline, out of 96. Every
resumed Recall was exact and timely and every ACK retired and
replayed exactly. Every accepted audit completed and active images
stayed within 20. No race report. These are instrumented runs, not
evidence of production latency or direct causation by the pipeline.

**Decision: no baseline change.** First test whether Capture calls
can reuse a successfully bound view that already contains their
exact committed receipt, without skipping the placement publications
that change physical routing. Prove coverage from the installed view
and its manifest generation, not from a previously observed ACK or
a stale row count. Match publication and reclaim probes in follow-up.
Do not prioritize deferring runtime close based on these measurements.
