# Fresh repinning removes repeated work against the same stale view

**Advance the fresh-repin policy as the next isolated comparison
baseline, not the shipping baseline.** Both ordinary arms passed
the preregistered paired screen and both race arms passed the
relative stress component screen. The absolute race serving gate
remains open: 14 and 15 live requests returned snapshot conflicts.

| Build / policy | First ACK (ms) | Timely historical / 300 | Timely live / 100 | Timely Capture / 160 | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- | --- |
| Ordinary nested | 44.46, 44.85 | 300, 300 | 100, 97 | 160, 160 | 50.16, 60.17 | 226, 220 |
| Ordinary repin | 42.28, 43.62 | 300, 300 | 100, 100 | 160, 160 | 31.72, 32.59 | 248, 246 |
| Race nested | 146.76, 145.97 | 33, 76 | 7, 12 | 160, 160 | 490.86, 469.46 | 58, 61 |
| Race repin | 146.84, 146.68 | 300, 300 | 86, 85 | 160, 160 | 84.53, 83.40 | 148, 151 |

Counts include all original offers. Packet p99 excludes refusals
and conflicts. Timely audits finish within 25 ms of enqueue.
Race queue refusals fell from 114 and 87 to zero in both
candidate blocks; all returned packets met the 100 ms deadline.
First ACK is exit to first acknowledgment of a write after reopen,
not just initialization. Race startup still exceeded 100 ms.

## What the trace changed

| Race policy | Live dispatched | Service attempts | Pins | Stale attempts | Live execution p95 (ms) |
| --- | --- | --- | --- | --- | --- |
| Nested | 74, 80 | 493, 488 | 145, 148 | 435, 425 | 307.12, 271.24 |
| Repin | 100, 100 | 191, 196 | 191, 196 | 105, 111 | 77.62, 82.83 |

All traced stale attempts were rejected by the journal snapshot
fence; no historical attempts were rejected under either policy.
The summed live stale-attempt time across all workers fell from
6.78 and 6.31 s to 1.88 and 2.04 s, plus 1.30--1.33 s of nested
backoff no longer incurred. These are inclusive, concurrent sums,
not elapsed wall time. Service nomination/search and journal work
inside a stale attempt overlap that attempt's timer. Across
candidate live requests, owner-lock wait accounted for 73--76% of
measured journal time in aggregate. The motion predicate itself was
only about 4 ms total per block. The comparison supports removing
same-pin work; it does not establish which concurrent owner activity
caused each remaining wait or conflict.

The directed test forced a relevant Capture after pin acquisition.
Nested rejected all five attempts; repin rejected its sole attempt;
a fresh pin returned the exact nine eligible events with a durable
journal. Both targeted Go suites passed with no race reports, and
every acknowledged receipt survived final exact replay. The
candidate's one-attempt flag is installed only by the lab archive
adapter. It must not be generalized to routes without repinning or
to error classes that can recover on the same view.

Next test deadline-budgeted fresh retries against the fixed
three-pin policy without changing the evidence fence. Separate
snapshot conflicts from late replies and audit regressions in that
comparison. Confirm against a second workload mix before any
shipping change.

Replay with `bash research/goal8-archive-repin-v1/run.sh OUT` and
rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, scratch build storage
and module downloads disabled. No production or network test.
