# Treat checkpointing as a bounded maintenance tradeoff

The first fresh Capture, not readiness, remains the restart
endpoint. Keep the ordinary coherent-read fixture as the
serving control. A completed checkpoint may move recovery
work out of the restart interval; it does not eliminate work
or guarantee the checkpoint is recent when a crash occurs.

Before another schedule trial, measure the first grouped write
after restart under an unchanged recovered background. Separate
queue arrival, writer acquisition, native transaction and
receipt publication, and distinguish index insertion from file
sync and automatic checkpoint work. This offers a direct
rescue that need not shift more work into concurrent Recall.
No deferred durability or earlier ready flag.

If a checkpoint policy is revisited, choose its trigger from a
predeclared WAL/operation budget, not from the best second of
this replay. Use an equal recovered cut and fresh schedules
including early crashes, mid-checkpoint crashes, stale
checkpoints, hot-tenant skew and comparable load without
backup. Measure the serving cost with maintenance included,
verify ordered search/cutoff parity in addition to durable
row identity, and confirm it cannot publish an incomplete
authority or create an unbounded restart dependency.
