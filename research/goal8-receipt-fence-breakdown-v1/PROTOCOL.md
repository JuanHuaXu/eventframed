# Disjoint receipt phase and corpus-fence attribution

Use the same two synthetic seeds and four arms as the receipt-flush
checkpoint, including the same offered schedule, hardware, SQLite
configuration, directed recovery controls and one clustered race replay.
Reusing those seeds allows a comparison on the same fixture, not an
untouched confirmation or an estimate of probe overhead.

Measure elapsed driver preparation, statement execution, finalize and
SQLite step under the existing per-connection probe. Flush time must be
inside step; do not add the inclusive phase twice. Report the uncovered
inside-driver and outside-driver portions. Check elapsed nesting for all
writes and report separately on the slowest six receipt executions and
Recall requests in each wave.

For waits on the corpus read fence, record measured ownership intervals
of Capture, other receipt readers, and generation backup on the handler's
monotonic clock. Only generation arms have generation backup ownership
attribution. Report exclusive Capture and generation-backup overlap,
receipt-reader-only overlap, and the uncovered interval. Another reader
does not directly block a reader; overlap can be consistent with queued
writer priority and does not prove which writer waited. Start and end
markers lie just inside ownership, and gaps are not proof of idle time.

No runtime policy change. Keep absolute and relative gates unchanged.
If preparation is negligible on slow writes, do not implement prepared
statement reuse as the next tail rescue. If backup does not account for
clustered waits, do not tune its fence alone. Run synthetic interval
negative controls and re-score the retained logs before checkpointing.
