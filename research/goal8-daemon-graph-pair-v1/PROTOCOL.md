# Coherent graph and snapshot publication on the configured daemon

Transfer the immutable committed graph/snapshot pair from the
earlier lab prototype. The actual service can read a published
pair for the enrolled tenant with one atomic load. It returns
caller-owned nested slices. An empty or unenrolled view falls
back to a coherent read under the store fence; a store without
the capability keeps its original reads. After a durable plain or
grouped Capture, publish the new snapshot with the same immutable graph.
Other committed snapshot mutations invalidate the pair and then
use coherent fallback. Reconstruction uses the store on reopen;
the pointer is not an authority or a durable record.

The pair protects the graph and its versioned snapshot, not
nomination that happened before the read or every subsequent
forecast input. Keep existing cutoff checks, journal validation
and retry policy. Force a graph change at the graph-read boundary
in both arms, a visible backfill and delete/reinsert during a
candidate read, and verify the delivered packet and the durable
journal on retry and after reopen. Also test rejected publication
(precondition failure), unenrolled scope, and caller mutation.
The test should demonstrate what the legacy arm can commit
when it takes the graph and snapshot at separate times.

Compare the existing separate reads and the published pair with
the worker off and with eight-slot idle wake. Keep the same
24-second mixed 40 Capture/s, 100 Recall/s, 12 historical read/s,
40-rotation schedule, fixed cutoff, local hash embedding, and
no backups. All four arms use ordinary builds with no latency
tracer; run directed controls separately under the race detector.
Reverse order in the second repetition. Measure offers from the
original deadline clock, confirmed peer replay, fixed-cutoff
exclusion, and first fresh durable Capture after a reaped exit.
Check that timed candidate requests actually used the atomic
pair, rather than measuring an all-fallback policy.

Keep absolute Capture/Recall 100 ms, historical reads 20 ms,
and restart 100 ms. Paired non-harm requires at most 5% p99
growth and no extra deadline misses in Capture, Recall or
historical reads. In worker-on pairs require at least 95% of
control one-second completions with the same total nomination
denominator and no worker errors. No claimed improvement in
answer quality; no live OpenClaw, provider, or production use.
