# Keep the receipt component and test independent decision publication

Cross ordinary versus cut-specific receipt exclusion with ordinary versus
atomically published decision binding. Use new seeds and both arrival clocks,
keeping the current no-change arm. Do not add improvements from separate
experiments. The receipt guard changed neither the cost of pinning nor the
wait to bind a current decision; those are separate variables.

A published decision token must carry the same view identity, graph and
committed decision snapshot. Read it after the scan, reject stale/retired
identities, and fall back when semantics are unverified. The cutoff-visible
writer and the receipt fence must preserve their ordering. Test future-only
epoch motion, mid-scan backfill/retirement, semantic updates, and a genuine
uncertain commit before any wider rollout. Benchmark memory, publication
and Capture non-harm alongside historical p99 and background freshness.

Before considering a shipping route, qualify coordinated paired backup and
restore, faulted I/O and ambiguous commits, feedback against stale receipt
epochs, and a second availability generator with multiple cutoffs. The
single lab cutoff cannot establish tenant-wide or production readiness.
