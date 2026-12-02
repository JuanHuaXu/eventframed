# Ready-only journal batching on native archive recovery

Compare direct autocommit with a bounded ready-only journal worker.
One ready row uses the same autocommit; two to four ready requests
share a SQLite transaction while holding the existing archive lock.
Do not wait for future arrivals. Preserve per-request snapshot
compatibility, cutoff and duplicate decisions, the row capacity,
and ACK only after the durable commit. Queue close rejects new
work and drains admitted work before the store closes. Only the
resumed wave can enable batching; seed and restart fixtures are
otherwise unchanged. A cancelled request is skipped before staging.

Run forced rollback and read-your-writes duplicate/conflict checks
and a concurrent close check before the load waves. Run four new
rotated pairs (2801/2843/2851/2861), ordinary and race, at 40
Captures/s plus 200 Recalls/s (160 and 800 offers, half live Recall).
Keep four Recall dispatch workers, exact suffix validation and
two-slot full auditing fixed, with the previous expiry and pace.
Measure actual durable write groups, not just queue pulls. Keep
exact receipts, duplicate and persisted journal checks, both Recall
classes, 100 ms first ACK and serving deadlines, +10% Recall and
Capture p99/first ACK, and 95% timely audit gates unchanged.
No baseline move from transaction amortization or partial passes.
