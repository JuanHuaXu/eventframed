# Loaded archive recovery and audit freshness checkpoint

This checkpoint publishes thirteen successive synthetic lab studies after
[loaded handler profiling](../goal8-archive-handler-profile-v1/CHECKPOINT.md).
It does not change EventFramed main, set a production default, or close the
joint serving and background-audit target.

| Question | Key evidence | Decision |
| --- | --- | --- |
| Can startup reuse verified availability timestamps? | [Startup verification](../goal8-archive-start-reuse-v1/RESULTS.md) | Four workers with timestamp reuse met the tested restart target; live serving still missed. |
| Can Recall avoid the mutable native reader without hiding a pending write? | [Pending-write split](../goal8-archive-pending-native-v1/RESULTS.md), [wait experiment](../goal8-archive-pending-wait-v1/RESULTS.md), [pinned receipts](../goal8-archive-active-read-v1/RESULTS.md) | Pinned receipts are the strongest serving candidate. Every historical Recall and Capture was timely, but one race live Recall conflicted and audit yield missed the relative guard in one pair per build. |
| Does retiring expired audits improve freshness? | [Audit expiry](RESULTS.md) | Two heavier race pairs gained 28 timely audits each. No ordinary audit expired and no ordinary pair improved; keep FIFO as the comparison baseline. |

Other trials in the series preserve the [admission experiment](../goal8-archive-audit-admission-v1/RESULTS.md),
[deferred decode](../goal8-archive-handler-late-decode-v1/RESULTS.md),
[reserved workers](../goal8-archive-recall-lanes-v1/RESULTS.md),
[borrowing](../goal8-archive-recall-borrow-v1/RESULTS.md),
[fresh pin](../goal8-archive-repin-v1/RESULTS.md),
[fourth pin](../goal8-archive-repin-budget-v1/RESULTS.md),
[startup parallelism](../goal8-archive-start-parallel-v1/RESULTS.md), and
[conflict attribution](../goal8-archive-conflict-window-v1/RESULTS.md).

Each directory includes a protocol, synthetic evidence, scorer, and runner.
From a full checkout of this branch with the pinned Go modules already cached,
run `bash research/goal8-archive-audit-expiry-v1/run.sh OUT` with an existing
empty output directory. The runner uses a disposable Go build cache and
disables downloads. To rescore the archived pair, decompress the two logs
to `OUT/ordinary.txt` and `OUT/race.txt` and run
`node research/goal8-archive-audit-expiry-v1/score.mjs OUT`.
The race build is a stress screen, not a production latency estimate.
