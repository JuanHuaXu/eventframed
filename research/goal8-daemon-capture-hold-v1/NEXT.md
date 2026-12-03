# Reduce synchronization frequency without weakening durability

Ready-only grouping at cap four is the starting control. In
the clustered fixture it can start the first transaction
before the remaining nearby offers have reached the queue.
A bounded aggregation window outside both Store locks is a
plausible alternative when the WAL sync interval dominates.
Freeze a short deadline and the same cap, and test always-on
versus a causal cadence trigger using only already-arrived
Captures. Never inspect the test schedule when admitting a
group. Include deliberate solitary Captures, clustered runs,
shifted clocks, and cancellation/deadline controls.

Compare the number and sizes of durable groups, Capture
acknowledgment p99 and misses from original offers, historical
and live Recall latency, and timely audits. Preserve the
process-death cut, exact idempotency receipts, cutoff controls,
and timed restart. Keep WAL sync enabled; no acknowledgment
before the full transaction's existing durability boundary.
If grouping costs too much steady-load delay or gives a
longer individual fence hold, retain the ready-only fallback.

Do not replace sync with an unsafe mode or present summed
overlap as realizable savings. Completion needs a measured
counterfactual on both traffic families.
