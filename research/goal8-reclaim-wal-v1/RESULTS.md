# Goal 8: WAL sync and four-row delete component

## Mixed-load attribution

WAL sync accounted for **98.0-98.8%** of measured native storage-commit
time across the six arms (rounded to one decimal place). Median sync was
2.61-3.73 ms and p95 was 4.01-4.27 ms per two-row delete commit. Within
each arm, frame encoding, append, apply, and the checkpoint check together
used under 2.4 ms total, across 29-48 deletes. This fixture hits no
material checkpoint cost. It does not bound checkpoint cost on a longer
run or a larger WAL. These percentages are not shares of total placement
or end-to-end latency.

All four ordinary arms met both serving targets. In race stress, the memo
moved timely Captures from 48 to 70 out of 96 with 396/400 timely exact
Recalls in each arm. Both missed Capture; total unready rose from 69.9 to
75.9 ms in that pair. Warm handoff, receipt replay, exact Recall, pair
resume, and placement drain/crash checks passed. No race was reported.

## Ready-row component experiment

| Build | Two commits of two, wall median (ms per four rows) | One commit of four, wall median (ms per four rows) | Two vs. one commit, sync median (ms per four rows) |
| --- | ---: | ---: | ---: |
| Ordinary, ranges over two arms each | 12.19-12.46 | 5.92-6.10 | 7.21-7.48 vs. 3.45-3.89 |
| Race, ranges over two arms each | 15.05-15.93 | 7.10-7.48 | 7.10-7.15 vs. 3.38-3.60 |

Both layouts used unchanged WAL sync settings. The four-row transaction
called sync once rather than twice and preserved four logical snapshot
invalidations. Rollback left every staged deletion present. After a clean
reopen, all deleted IDs were absent, unrelated rows were still readable,
and the snapshot matched. These are component checks, not power-loss or
interrupted four-row publish/reclaim checks.

**Decision: retain as feedstock, no baseline change.** Test an integrated
candidate with three arms: cap-two/pair, cap-four/pair, and
cap-four/opportunistic four. Prefer four only when four contiguous
committed append rows are already available; otherwise keep the existing
pair policy without new wait. Compare cap-four arms directly to avoid
attributing a bigger admission window to batching. Verify no ready
four-row admission silently changes receipt, search, or replay semantics.
Extend process-death cuts across four-row sealed publication, native
deletion, and partial/uncommitted retirement; measure restart and serving
before promoting. The isolated component's per-row savings do not show
how often four rows are ready or whether the complete policy meets targets.
