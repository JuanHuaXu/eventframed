# Reduce observer bookkeeping without weakening durable acknowledgment

Compare stock SQLite load plus explicit transaction, fully guarded
single-statement autocommit, and the same autocommit using at most 64
already-verified registered issues to avoid the pre-lookup SELECT.
The cache is an optimization for the immutable issue scope, never
an acknowledgment authority. Keep WAL synchronous FULL, the durable
result and digest checks, compare-and-set on the full row identity,
and exact durable replay or a conflict on the zero-update path.

Use the established fixed timer, native direct singleton writer,
12 ms issue spacing, four Recall lanes, and active audits. Repeat
four rotated blocks in two fresh simulated timing regimes, stable
and delayed, with a different held-out seed domain from the previous
visibility traceback. No schedule or deadline is fitted. Race smoke
uses block zero. Record durable acknowledgment phase p95 separately
from whole-probe time, publication timing, deadlines and Recall p99.

The proposed lab promotion requires a 10% lower ack-phase p95 and no
lost timely result or Recall deadlines, with at most 5% whole-probe
p95 or Recall p99 regression, in every ordinary block of both
regimes. Compare the combined candidate to both controls for
non-inferiority and to stock for gain. Report no-event/miss probe
measurements, separated from successful ack. These timings include
database work but do not identify physical sync counts.

Verify exact read-before-ack, no cross-scope ack, stale cached
ordinal rejection, digest conflict, two-handle idempotency, and
process cuts before the statement and after durable return with
restart reconciliation. Internal SQLite power-loss and cancellation
after ambiguous durable I/O are not claimed. No production changes.
