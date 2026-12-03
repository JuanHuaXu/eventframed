# Which lock holders overlap durable audit waits?

Keep all sources ready and the original 20 ms audit and 100 ms
foreground gates. Pair trace-off/on waves at 0, -35, +7 and +19 ms audit
start offset; offer 40 Captures/s, 100 Recalls/s and 96 audit jobs.
Run ordinary and race builds. Preserve FIFO, authentication, reopen
and duplicate replay. No scheduling intervention.

Record asked/acquired/released monotonic intervals at each shared
store lock site. Assign joint reader overlap to the active set just
once. Leave unowned gaps unattributed. Join locks to audit bursts and
verify independently measured wait within 0.5 ms per application.
Fail on overflow or overlapping exclusive ownership.

Trace-neutrality screen: at most 3 ms absolute paired p95 difference
on each foreground route, identical eventual audit count, and at
most one eight-offer difference in timely completion. Otherwise keep
conclusions confined to traced executions. Overlap is not a causal
estimate of how much time a replacement would save.
