# Receipt flush attribution

Run the six-second fixed handler workload (40 Captures/s, 100 Recalls/s,
12 audits/s) on synthetic seeds 256019 and 852089, steady and clustered.
Keep the prior absolute deadlines and 5% relative p99 guard, and the
same six backup offers and three rotation times. Compare no-backup
single sidecar, timed single sidecar, generation rotation alone,
and identical generation rotation with timed paired backups.
Keep one clustered race replay for correctness, not latency.

Attach counters by SQLite connection TLS only during receipt Exec.
Measure scoped Darwin fsync and F_FULLFSYNC call spans, keeping the
existing flags, results and cancellation semantics intact. Require a
nonzero count on committed generation receipts, validate that measured
call time nests inside Exec, and verify exact restoration and process
cuts as before. Include non-flush Exec time and compare both typical
and >10 ms Exec cases; distinguish request tail from commit tail.

A large unmeasured remainder would reject the claim that these commit
spikes are primarily attributable to the instrumented calls. If little
time remains outside the calls, their wall time still includes potential
scheduling and shared-resource contention. This does not time APFS
internals, directory operations, corpus sync, or actual device service.
Compare rotation-alone with timed backup rather than attributing the
paired difference to a particular system call. Do not promote from the
instrumented replay or revise a durability policy on its evidence alone.
