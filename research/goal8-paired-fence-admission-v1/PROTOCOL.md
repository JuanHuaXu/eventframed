# Bounded joint-fence acquisition under loaded rotation

Compare no backup, single-sidecar timed backup, generation proof
with blocking lock acquisition, and generation proof with bounded
joint acquisition. Reuse the matched six-second steady/clustered
handler and audit schedule, two seeds, six offers, and deliberately
overlapping rotation times. Use the same proof and restore mechanism
in both generation arms. Compare all offers, including refusals and
deadline failures. Assert old absolute deadlines and relative 5%
serving gates against no backup; no production change.

The challenger preserves Store-then-journal order, uses both
TryLock operations, and releases the Store fence if the journal
is occupied. Retry every 500 us until the original offer plus 25 ms,
then refuse without creating a stage. Capture still occurs only when
both fences are held; the accepted boundary is actual staging time,
not the scheduled offer. Check pre-offer receipts and no post-snapshot
events for every sealed bundle. Do not retry after staging starts.

Trace acquisition elapsed, blocking journal wait, successful
outer hold, outer time spent in rejected probes, native clone,
and combined journal critical section. A held-journal directed
test must keep the outer Store fence available and must refuse
on expiry. Run a clustered race subset and archive negative results.
