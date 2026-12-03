# Qualify serving before expanding the worker's budget

Keep eight-slot idle wake as a lab comparator wherever the cutoff
witness already applies. Do not use this as a signal that more
credits or more workers are safe. This route still checks only
whether Recall is active at selection time; a Recall can enter
while the worker is running.

The next discriminating test is an isolated worker-off versus
eight-slot wake comparison under the unchanged offer schedule.
Keep nomination accounting in the off arm, prove no work starts,
and instrument foreground subphases in separate traced arms.
Partition candidate/state time into pure candidate work, graph
read, committed snapshot wait, support/omission certificate
reads, and residual fan-out. Preserve the existing nested
writer-fence/receipt measurements and check probe perturbation.
This will distinguish pre-existing serving stalls from incremental
worker harm. Do not infer the difference by comparing separate
studies or by conditioning only on successful Recalls.

After serving attribution, test heterogeneous scopes and dense
backfill alongside disjoint future-only writes. Compare fair
deadline-aware admission against this FIFO under the same
non-accumulating start budget. Count intentional refusals in the
denominator and report per-scope freshness, distinct completed
proposal coverage, and reused versus independent evidence.
One-second completion is not a downstream learning result.
