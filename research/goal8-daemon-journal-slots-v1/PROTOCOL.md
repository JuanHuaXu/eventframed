# Two journal admissions on the coherent daemon path

Every arm uses the published graph/snapshot pair, group Capture,
fixed compaction, the generation journal and the same historical
cutoff. Cross unlimited versus two journal admissions with the
audit worker off versus the eight-slot idle-wake candidate.
Use two 24-second repetitions in reverse order, identical
40 Capture/s, 100 Recall/s, 12 historical read/s and 40-rotation
schedules, and no backups or request tracing.

Acquire a permit after encoding but before the journal ID
stripe and corpus read fence. A canceled admission waiter
holds neither lock; an already-admitted request still uses
the existing lock, validation, transaction and acknowledgment
path. The generation writer's early startup wait remains
outside admission, since the attempt releases the permit on
return. The limiter does not change durable replay, event
availability, job classification or historical cutoff.
It caps in-flight attempts, not admission latency, fairness,
or the number of active Capture writers.

Under the race detector in the generation-journal fixture,
fill both permits and test cancellation, a cutoff-visible
group Capture, and a strictly future group Capture while
the next journal waits. Require the stripe and store writer
fence to stay free during that wait. A canceled or stale
attempt leaves no row, a compatible old attempt is durable,
and fresh, exact and conflicting retry behavior remains
unchanged across reopen. Keep the earlier graph-pair and
background cutoff controls.

Record admitted attempts and peak occupancy to verify the
limiter really ran, with exact Capture replay and historical
journal reopen for each wave. Use original offer times for
deadline misses. Relative non-harm requires p99 growth at
most 5% and no additional misses per foreground operation.
Worker-on arms must retain at least 95% of one-second
completions with total nominations accounted and zero worker
errors. Absolute budgets remain 100 ms Capture/Recall and
first durable Capture after restart, and 20 ms historical
reads. Treat an improved percentile and a missed deadline
as different facts. No live agent/provider or production use.
