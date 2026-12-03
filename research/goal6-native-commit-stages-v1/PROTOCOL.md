# Native synchronous Capture commit attribution

Replay four paired ordinary and race waves with audit phase offsets
0, -33, +9, +16 ms. All evidence is ready. Keep 40 Capture/s, 100
Recall/s and 96 audits per wave. Deadlines and neutrality guards are
unchanged (100 ms foreground, 20 ms audit, 3 ms paired p95, one
audit-burst difference, identical eventual count).

Trace only Capture's singlefile transaction in a private copy of
pinned LibraVDB v1.6.13. The native interval is split into mutex
wait, frame build, WAL append, synchronous WAL call, state apply,
and checkpoint probe. Keep pre/post-engine time separate. Require
native intervals to partition the enclosing Capture transaction
tail and not duplicate overlapping reader time. A checkpoint
probe can be a no-op. Synchronous WAL timing is end-to-end inside
the sync call, not an estimate of physical disk latency.

Do not change acknowledgement, sync policy, lock ordering, or
persistence. Reopen/replay, authentication and disposition tests
remain mandatory. No provider calls or production access.
