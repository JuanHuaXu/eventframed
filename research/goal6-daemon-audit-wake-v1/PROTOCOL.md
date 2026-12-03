# Short queue and retained-tick idle wake on the configured daemon

Keep the previous fixed-cutoff witness in every arm. Compare the
128-slot FIFO with ticks, the eight-slot FIFO with ticks, and the
eight-slot FIFO with coalesced idle wakes. All use the same 50 ms
diagnostic ticker, one worker, no backup, no request tracing and
the same 40 Capture/s, 100 Recall/s, 12 historical reads/s schedule
for 24 seconds. Reverse arm order on the second repetition. The
middle arm isolates queue depth; it is first-order balanced by
position but not a randomized block trial.

Each tick sets one credit. Later ticks replace rather than add to
an unused credit. The candidate can spend a credit only at a tick
or after a Recall exits and the active count reaches zero. A
buffered notification authorizes nothing on its own: a new Recall
may already be active when it is handled. Keep one pending signal,
the same execution callback, preflight and postflight checks,
deduplication, original event IDs, deadlines for foreground
operations, and exact receipt replay. A new Recall may arrive just
after a worker starts; the serving experiment includes that risk.
The candidate does not renew credits or publish new evidence.

Run the inherited 24 race-enabled cutoff cases and directed
checks for no extra dispatch without a tick, no busy or cancelled
dispatch, FIFO order, empty-queue credit and coalesced wake-ups.
Report the number of starts that actually consumed an unused tick
after an idle notification. That proves the new scheduling route
ran, not that each such dispatch would otherwise be lost.

For each pair, report timely completions within one second over
all nominations including drops, all completions and their age,
queue depth, in-wave stale and failed jobs, and operation miss
counts and p99 from original offer time. No idle drain. Each
candidate must improve timely count, retain at least 95% of
matched completion volume, and cause no extra misses or p99
increase above 5% in Capture, Recall or historical reads. Require
nonzero wake-path starts to interpret a wake effect. Compare depth
8 against depth 128 and wake against both controls. Absolute
deadlines and restart to a fresh durable Capture are unchanged.

This targets FIFO aging under disjoint future-only ingest. It
does not test fair admission across tenants, dense backfill
under load, or downstream utility; the directed cutoff cases
exercise harmful mutations, not their prevalence. No live
agent/provider calls or production changes.
