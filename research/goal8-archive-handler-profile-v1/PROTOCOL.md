# Attribute loaded Recall latency and audit admission

Repeat the eager/staged/staged/eager handler benchmark unchanged in
both builds. Require the same 104-receipt post-commit cut, the same
original-offer denominator, verified journals and final receipt replay.
Instrument every Recall that reaches a handler in both arms. Do not
replace validation, alter audit admission or loosen journal durability.

Measure original offer to Recall worker start, request pin acquisition,
service preparation, nomination, scoring, journal, packing/enqueue and
residual handler time. Record native searches inside nomination, and
JSON marshal, owner lock wait and SQLite insert inside journal. Record
sums across retries. Top-level phases and nested work are reported
separately and checked against request duration. Split late historical
and live successful packets, plus conflicts and queue refusals. The
probes change timings in both arms; do not claim their non-inferiority
or infer a removable delay by adding medians.

Observe the audit worker's existing tick decision, sampling whether
the queue was nonempty and whether a Recall was active. Capture the
counters at the four-second scheduled Recall offer boundary, then
again after drain. Count observed pending/blocked/idle ticks and
started jobs. Pending length and active count are concurrent
observations, not a joint transactional snapshot. A delayed scheduler
may coalesce ticks. Reconcile final queue statuses and existing age
records with accepted demand.

No production access or endpoint change. This is retrospective
attribution in synthetic handler processes, not an optimization trial,
full deployment comparison, or proof of audit usefulness.
