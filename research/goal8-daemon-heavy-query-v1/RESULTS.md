# Flat under mixed load on the same tenant

Eight instrumented, counterbalanced synthetic daemon waves queried the
same tenant receiving 40 Captures/s. Each wave offered 960 Captures,
2,400 live Recalls, 288 fixed-cutoff historical reads and 40 rotations.
There was no scheduled native checkpoint. Counts include rejected
snapshots against their original offers; a prompt refusal is not a
successful response. Restart ends at the first fresh durable Capture.

| Seed | Prefill | Index | Restart ms | Capture p99 ms | Recall p99 ms | Historical p99 ms | Misses C / R / H | Live 409s | Worker within 1 s / nominated |
| --- | ---: | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| 208593690 | 320 | HNSW | 219.39 | 94.51 | 466.84 | 135.86 | 7 / 645 / 219 | 575 | 39 / 2114 |
| 208593690 | 320 | Flat | 86.93 | 74.09 | 80.02 | 245.31 | 8 / 20 / 95 | 0 | 88 / 2689 |
| 208593690 | 960 | HNSW | 309.41 | 138.43 | 913.65 | 304.26 | 215 / 1749 / 288 | 1254 | 10 / 1435 |
| 208593690 | 960 | Flat | 115.61 | 45.21 | 54.42 | 58.04 | 0 / 3 / 81 | 0 | 68 / 2689 |
| 1469792172 | 960 | Flat | 115.37 | 50.13 | 64.05 | 66.83 | 0 / 1 / 79 | 0 | 62 / 2689 |
| 1469792172 | 960 | HNSW | 314.50 | 142.22 | 928.05 | 261.17 | 214 / 1749 / 288 | 1255 | 9 / 1434 |
| 1469792172 | 320 | Flat | 87.74 | 34.94 | 45.22 | 49.93 | 0 / 0 / 83 | 0 | 88 / 2689 |
| 1469792172 | 320 | HNSW | 220.57 | 91.40 | 467.51 | 141.29 | 7 / 632 / 221 | 568 | 45 / 2121 |

All 7,680 Captures returned and replayed exactly, including late
ones. Both indexes matched all 384 native top-20 oracle probes
across two cutoffs and pre/post recovery. A backfill at the cutoff
and its subsequent retirement passed in each wave. This verifies
the tested fixture's score sequences and visibility rules, not
retrieval relevance or agent outcome quality.

Flat passed three of four matched non-harm screens, including both
960-prefill comparisons. The first 320-prefill pair regressed
historical p99 despite fewer historical deadline misses and had one
additional late Capture. Flat had no live snapshot refusals in these
waves, versus 3,652 for HNSW. The difference is an observed result
under concurrent mutation, not proof of an independent causal
effect through any one phase. One 320-prefill Flat wave met both
100 ms foreground deadlines, but no Flat wave met the combined
absolute gate. Both 960-prefill Flat waves exceeded 100 ms on
restart, all four missed historical deadlines, and 62-88 timely
audit jobs out of 2,689 nominations per Flat wave leave freshness
open. None of these measurements qualifies production or changes
the release baseline.

**Decision:** keep Flat as the comparator for this lab fixture and
retain both negative cases: heavy-tenant restart and the unstable
historical-read tail. Do not generalize the earlier roughly 59 ms
restart result to larger or mixed-query corpora.

Re-score with `node score.mjs | diff -u summary.json -` and verify
the guards with `node --test score.test.mjs`. Replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
