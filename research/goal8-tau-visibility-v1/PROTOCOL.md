# Attribute result deadline misses without moving a poll

Reuse the established 12 ms issue spacing, fixed and forecast check
schedules, stable and delayed tapes, direct native writer and durable
observer. Do not change the 56 ms terminal poll or the 60 ms result
deadline. Cross each schedule with tracing on/off in four matched,
rotated ordinary blocks. Run the first block under race as a
correctness smoke test. This is diagnostic replay, not fresh policy
confirmation or promotion evidence.

Trace the successful storage engine's unlock which makes an immutable
result row eligible to be read. Capture the clock immediately before
and after unlock on the same process monotonic clock. Verify each
recorded commit LSN against first visibility in the reopened store.
These bracket storage visibility, not the time a contending reader
actually gets access. Do not use write return as either boundary.

Trace each observer check's requested time, start, journal lookup
entry and exit, outcome, and durable acknowledgment return. Distinguish
four missed-result classes, in priority order:

1. Unlock lower bound after the deadline: no poll could see it in time
   under the traced run.
2. Successful lookup returned by the deadline, but acknowledgment did
   not: time was lost after reading the row.
3. Unlock upper bound by the deadline, and all lookups that began
   before the deadline had returned a negative result by the deadline:
   no timely lookup reached the row. Use actual read outcomes, not
   an inferred order for a probe that bracketed visibility.
4. Other cases are unresolved, including seeing the row only in a lookup
   already spanning the deadline, and unlock brackets crossing it.

A result visible before the deadline is not proof a new poll and
ledger commit would have fit. The classifications are based on
actual gate times, not an oracle replay that holds contention fixed
after moving checks. Compare tracing overhead via result deadlines,
Recall p99 and publication p95; report disagreements and don't pool
traced and plain rates. No source calls or production changes.
