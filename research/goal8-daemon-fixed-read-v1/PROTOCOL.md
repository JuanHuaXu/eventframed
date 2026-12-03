# Fixed-cutoff historical query reuse

Use the paired daemon lab with 960 prefill events, 40 Captures/s, 100 live
Recalls/s, 12 historical reads/s, 24-second waves, and background audits and
rotations. Cross cache off/on with aligned/shifted arrivals using the two
inherited counterbalanced seeds. Use ready-only Capture grouping, exact Flat
prefilter, checkpoint publication, and the same earlier-cutoff audit reserve
in all arms. Every other historical query has a distinct suffix in both arms.
These are development schedules, not untouched transfer evidence.

Reuse only the exact tenant, vector, cutoff and limit. Bound retained results
by entries, bytes and witness age; cap each copied graph. Invalidate for
cutoff-visible inserts, semantic graph invalidation and uncertain grouped
writes. Native fallback remains authoritative; the durable receipt still
checks the witness. Require exact ordered native search equality on 12 cached
oracle probes before and after restart, plus backfill and retirement checks.
These are retrieval controls, not handler output equivalence across arbitrary
graph state or overall answer-quality evaluation.

Each matched pair must reduce historical p99 at least 5% without increasing
misses, keep each other serving p99 within 5% without additional misses,
retain at least 95% of timely audits with no failed jobs, and keep restart
within 5%. Report absolute serving and restart gates separately. Do not
promote on aggregate gains that hide an aligned or shifted regression.
