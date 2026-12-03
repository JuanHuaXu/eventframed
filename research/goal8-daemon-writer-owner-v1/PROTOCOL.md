# Assign historical-read waits to timed lock holders

Cross aligned/fully shifted arrivals with trace off/on. Keep
960-row prefill, exact Flat filtering, FIFO capacity eight,
no checkpoint, fixed cutoffs and deadline accounting. Both
seeds repeat the previous timing-factor extremes in reverse
order. Trace only historical requests at the HTTP boundary.
In trace arms also record Capture's event and corpus-writer
lock intervals, the maintenance observation's writer interval,
shared receipt lock intervals, and rotation calls on the
daemon's monotonic clock. A rotation call is not a lock hold.
The wait interval begins immediately before acquisition and
ends immediately after it. Release is marked before unlocking.

Intersect read waits with exclusive hold intervals on the
same resource. Report covered and uncovered time, multiple
owners, time after final measured release, and overlap between
a pending exclusive writer and shared receipt ownership.
That overlap is consistent with a queued writer blocking
new readers, not a measurement of causal savings. Report
all, on-time, late and slowest-12 strata. Use the same 5%
p99 and no-new-miss perturbation checks as prior tracing.
Reject truncated logs, untraced contamination, nonmonotone
clocks, or overlapping exclusive ownership on one lock.
Verify exact retrieval, cutoff and durable recovery. Leave
runtime policy and timing gates unchanged.
