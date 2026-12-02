# Goal 8: Attribute reclaim WAL cost and test amortization

**Profile.** Reconstruct the published warm placement fixture and apply
the existing memo and reclaim probes. Hold the two-slot append cap,
compaction policy, durability settings, and warm restart protocol fixed.
Use ordinary ABBA and one race-instrumented pair, with 96 Captures at
40/sec and 400 Recalls at 100/sec. Measure successful two-row reclaims
started in the 2,475 ms load window. Subdivide the native storage commit
into engine lock wait, WAL frame encoding, WAL append, WAL sync,
application to in-memory state, and checkpoint check (including any
checkpoint it runs). Exclude failed and marker-only attempts from this
breakdown. Match each trace to its outer commit and check that nonoverlapping
subspans fit inside that span. Collect counters only in temporary test
processes; the commit order is unchanged.

**Batch component.** Without serving concurrency, compare two transactions
of two deletes against a single transaction of four deletes with all four
rows ready. Use the exact native delete transaction, including the agency
preflight and durable runtime snapshot update. Preserve four logical
snapshot invalidations on both sides. In each build, use fresh stores,
ABBA order, and twelve repetitions per arm with the same live row count.
Report wall and sync time per four rows. Count sync calls and check staged
rollback, retained unrelated rows, deleted IDs, and durable snapshot after
clean reopen. This is not fault injection, an integrated batching policy,
or a restart-latency benchmark. Timing receipts and warm-handoff gates still
come from the separate, unmodified placement experiment.

With cached dependencies, run `bash run.sh /existing/output profile` and
`bash run.sh /existing/output batch` from this experiment directory.
Both build in temporary directories and use no network or production data.
