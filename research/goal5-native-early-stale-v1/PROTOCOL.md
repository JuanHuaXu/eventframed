# Reject witnessed stale journals before queue admission

Compare the existing locked-or-queued stale check with the same
path preceded by a reject-only guard. Capture publishes its latest
committed receipt revision and availability only after publication.
The guard requires a matching pinned snapshot, a strictly newer
committed receipt available at or before the cutoff, and an ID not
previously persisted or offered. Preload existing IDs and register
offered IDs before their write; the bounded registry disables early
rejection on saturation. It never authorizes a journal. Repeat and
in-flight IDs use the existing duplicate-first durable check.
Missing evidence or future-only motion falls through. No pending
intent is authority.

Unit-check equal cutoff, a future-only write, durable exact and
conflicting repeats, reopen preload, and saturation. Compare on
three fresh schedules (3041, 3061, 3079), ordinary and race,
40 Captures/s and 200 Recalls/s after reopen. Keep full audits,
six startup workers, four Recall workers, durable batches, and
the same bounded retry policy in both arms. Count stale checks
avoided at the lock separately from total timely offers.
Keep the existing joint gates; no production or utility claim.
