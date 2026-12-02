# Parallelize sealed-archive verification before readiness

Compare serial versus two workers for archived-file verification
only, in serial/parallel/parallel/serial order in both builds.
Both arms use the same exact archive checks and join all work before
opening the service. Mutable-file checks, receipt repair and recycle
remain serial. A corrupt sealed receipt must block both policies.

Use the same staged restart at a 104-receipt post-commit process cut,
with 160 resumed Captures at 40/s and 400 Recalls at 100/s. Hold
three-pin Recall, late decode, shared queues and bounded/as-of audits
fixed. Seed waves remain serial. Measure ownership, archive
verification, first recycle, metadata open and service construction.
Use elapsed wall time for the parallel stage, not summed worker time.

Advance as a lab startup baseline only with faster first ACK in
both pairs of both builds, no loss in timely Capture or either
Recall class, packet p99 within 10% of control, and at least 95%
of paired timely audits. Report 100 ms startup independently.
Preserve exact recovery and test corrupt and intact reopens.
No shipping or socket-level readiness claim.
