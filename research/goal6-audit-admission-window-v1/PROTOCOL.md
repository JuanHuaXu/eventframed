# Deadline-bounded foreground-aware admission for pinned audits

Compare separate-immediate and owned-immediate with two timing
policies using the identical owned copy: fixed wait 4 ms, and wait
while foreground work is active, at most until offer plus 8 ms.
The quiet policy gets only actual foreground start/completion
notifications. Its timeout starts work even if foreground is
still active. No refusal, batching-delay or policy-specific
offer may be removed from the denominator.

Bind each audit to the latest published LSN at actual offer
dispatch, before the wait. Check publication/dispatched ordering
against the writer ledger, then check every returned historical
projection against that exact LSN. Offer deadlines still run from
the scheduled offer time. A wait cannot silently evaluate a newer
commit or create a second independent witness. A simultaneous
foreground start after the quiet check is allowed; the gate does
not reserve or lock the foreground lane.

Cross the prior sparse/dense audit overlap shapes with steady and
clustered foreground schedules at the same per-second rates
(40 mutations, 100 native reads, 12 audit batches); use two fresh
synthetic seeds per crossing and a targeted race replay. The
clustered shape offers 4 writes and 10 searches in the first
20 ms of each 100 ms period. Policies cannot see that calendar.
Compare all offers, record absolute 100 ms foreground and 20 ms
audit deadlines, foreground p99, LSN parity, native scan count,
offered/staged pressure, actual waiting and forced releases.

A timing policy qualifies only if no absolute deadline is missed,
every result is scope-correct, and foreground p99 is within 5% of
separate-immediate in every ordinary block. Also compare directly
with owned-immediate to isolate timing from scan reuse. These are
native-storage waves, not an HTTP or production workload.
