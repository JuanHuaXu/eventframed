# Cheaper acknowledgment bookkeeping did not rescue deadlines

All arms used the same fixed checks, native direct singleton
publisher, stable and delayed release families, and fresh seeded
tapes. The candidate kept durable acknowledgment fully synchronous.
Its cache held only the immutable registered issue scope, and the
autocommit statement still guarded the entire durable row identity.

| Ordinary regime | Stock timely / marked | Autocommit timely / marked | Cached autocommit timely / marked |
| --- | ---: | ---: | ---: |
| Stable | 208 / 214 | 213 / 214 | 214 / 214 |
| Delayed | 193 / 214 | 198 / 214 | 181 / 214 |

Ack-phase p95 was 0.76-0.88 ms for stock, 0.79-1.03 ms for guarded
autocommit, and 0.96-1.30 ms with the cached issue. The cached arm
was slower in that phase in all eight blocks and passed no joint
gate. Its p95 for probes without acknowledgment improved in only
three of eight stock comparisons. The autocommit-only arm did
not improve acknowledgment p95 by 10% in any block.

The cache lookup occurs *before* the measured acknowledgment
phase, so its higher ack p95 cannot be interpreted as the intrinsic
cost of a map lookup. Publication returns by deadline in the
delayed regime were 207 stock, 209 autocommit, and 191 cached.
The delayed acknowledgment count is therefore not an isolated
estimate of sink overhead. Stock stable Recall p99 varied between
15.40 and 83.41 ms even while every Recall met 100 ms, reinforcing
the need for paired measurements instead of attributing all tail
differences to the query change.

The full-row compare-and-set rejected stale ordinals and cross-scope
results, and two independent handles produced one durable winner.
An exact retry remained idempotent; changed bytes triggered a
conflict. The autocommit process cuts before the statement and
after return, and the three stock cuts, each converged to exactly
one acknowledgment after reopen. This is not an internal SQLite
commit interruption or power-loss test. Across ordinary and race
arms, all 6,150 Recalls met 100 ms, all corresponding foreground
receipts and 1,614 results reopened exactly, and all 361 admitted
audits drained.

**Decision:** retain the guarded-update safety test; retire this
bookkeeping change as a latency rescue. No baseline change.
A writer or sink change should address a measured durable-service
bottleneck without weakening custody rather than optimizing
the number of SQL calls in isolation.

Verify with `node score.mjs`. Run
`sh run.sh FRESH_OUTPUT_DIR EVENTFRAMED_REPO` for a fresh replay.
The runner uses cached modules and cleans its private Go cache.
