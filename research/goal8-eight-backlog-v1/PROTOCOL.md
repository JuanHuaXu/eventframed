# Goal 8: Qualify restart and a new load schedule for eight slots

Compare four and eight coupled slots with the same memo, warm handoff,
and opportunistic four-row batching. Use mirrored A/B/B/A in ordinary
and race-instrumented builds. There is no early-credit arm.

**Full backlog.** Through the real isolated daemon HTTP handler on a
Unix socket, offer exactly four or eight Captures with placement parked
at revision one. Verify fresh ACKs, append state, current and historical
Recall, and no admission one beyond the cap. Kill the owner with
SIGKILL only after this witness. Start a replacement on the same data
with the park disabled. Measure reaped-process exit to socket-ready
signal and then HTTP 200; use the constructor trace to measure just
mandatory backlog placement. Check retired markers, identical content,
exact duplicate receipts and as-of Recall. This is not a power-loss
test or a comparison with equal pre-crash work: eight slots permit twice
the durable backlog at the cut.

**Jittered continuation.** Repeat the usual restart and mixed-load
fixture but replace equally spaced Capture arrivals with a frozen
eight-position jitter pattern (0, -9, 8, -6, 11, -4, -7, 7 ms).
It sums to zero across a cycle and preserves order. Keep 96 Captures,
25 ms nominal spacing, and 400 Recalls at 100/sec. Use the same service
gates and exact replay checks. The staged restart of this serving run
still begins from its original small backlog; the full-backlog test
above qualifies a different failure case.

Run `bash run.sh /existing/output` with cached dependencies. Production,
the published baseline, and GitHub are untouched.
