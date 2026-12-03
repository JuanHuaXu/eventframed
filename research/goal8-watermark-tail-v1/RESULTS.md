# Watermark tail attribution

This offline reanalysis uses the two ordinary synthetic seeds from
the [watermark study](../goal8-journal-watermark-v1/RESULTS.md).
It compares the 24 slowest high-watermark backup Recalls per seed
with the exact same offer times in the no-backup and fixed-compaction
controls. It does not select new workloads or re-run the benchmark.

| Seed | All candidate Recall misses | Candidate top 24 overlapping merge / after backup callback | Matched top-offer median Recall: fixed / watermark no backup / watermark backup |
| --- | ---: | ---: | ---: |
| 414197 | 7/2,400 | 10 / 24 | 55.46 / 45.98 / 89.92 ms |
| 786433 | 29/2,400 | 24 / 20 | 7.48 / 38.94 / 164.78 ms |

All 36 misses overlapped a merge worker, but only 24 of the
36 were offered while that worker was already active. This distinction
matters: long requests are mechanically more likely to overlap a phase.
For the second seed's 24 worst offers, 21 arrived during a merge in the
backup arm and all 24 did in the no-backup control. No miss in the backup
arm overlapped the measured interval *before* the backup callback started.
The after-callback span includes cloning frozen parts, syncing, hash and
shape checks, and publishing the manifest; those subphases are not timed
separately. Its p95 increased from 114.02/114.66 ms (fixed)
to 201.44/191.26 ms (watermark). The after-callback span covered
315/342 of the 2,400 offer times in the watermark arms, including
7/22 of the misses. These are associations, not causal attribution.

There is a concrete work-amplification mechanism. The compactor chooses
the newest four contiguous frozen parts. Both watermark backup waves
merged at rotations 27, 30, 33, 36, and 39. With only three new parts
between those requests, the previous output stays in the selected
suffix. Fixed compaction at each fourth rotation did not exhibit that
pattern on these traces. Reported rows per watermark merge grew
from 200 to 900, for 2,800 and 2,797 copied rows in total,
versus 2,300 per fixed wave. The last watermark builds took 263.8
and 287.6 ms, against fixed maxima of 83.5 and 116.1 ms. This
explains part of the increased work, not how much latency it caused.

**Decision:** do not change the baseline or tune the threshold again
yet. First compare the same watermark and durability contract with a
bounded lighter-window planner. Separately trace the after-callback
backup phases; do not replace verification with a size check. The
planner is tested as a pure function, not yet a runtime candidate.

Reproduce with `node attribute.mjs` and `node --test attribute.test.mjs`
from this directory. The scorer checks matching offer schedules and
clock order. `go test -race ./research/goal8-watermark-tail-v1` from
the repository root checks the planner against an exhaustive oracle.
