# Retire first under live append pressure

Both arms keep eight append slots, exact post-lock reuse, one-slot
seal preparation, cutoff-aware leases, staged restart and the
qualified required noncanonical merge. Compare matched control/
retire/retire/control order in ordinary and race builds, with 96 then
160 Capture offers at 40/s, 400 Recalls per wave and audits.

After successfully publishing the current sealed batch, the
candidate skips starting the next private image only when a Capture
waiter is already registered. Cancel any stale preparation without
joining it until after the current batch has reclaimed and signaled.
This observation does not reserve or grant a slot. Uncovered next
batches are sealed normally; all durable marker, pin, publication
and crash boundaries remain unchanged.

Record the count of deferred preparations and matched resumed-window
sampled reclaimed rows, reclaim and backoff per row, actual ACK and
100 ms deadlines, exact Recall and replay, audits, and exit-to-first
fresh ACK. The scheduling hypothesis is falsified as a standalone
rescue if skipped work does not improve the repeated serving gate,
regardless of isolated reductions in contention.
