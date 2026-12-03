# Ready-only Capture group commit with paired recovery

Use the existing synthetic handler harness: six seconds, 40 Capture/s,
100 Recall/s, 12 historical audits/s and the same generation rotation and
paired-backup offer times. Freeze seeds 108761 and 699281 and both
steady and clustered arrivals. Cross cap-one versus cap-four with
backup disabled versus enabled; all arms use four Capture callers,
one native commit worker, four Recall workers and the same 64-slot
ready queue. Drain immediately available jobs only, without a timer.
Cap-one is a matched laboratory control, not the shipping baseline.

Stage eligible rows and one final runtime state in one durable native
transaction. Commit receipts identify the whole group. Partition
idempotency by collection and event ID; conflicting or pre-staging
canceled jobs must not poison unrelated valid inputs. After staging,
a canceled caller may have an unknown outcome and may retry by ID.
An ambiguous commit stops later writes on that instance until reopen.
Maintain ordered ingest-motion versions, one visible final snapshot
and no success before durable publication. Audit LSN is the most
recent published receipt when its offer is enqueued; independently
verify exact historical rows, scope/as-of checks, backup corpus prefix
and acknowledged receipt recovery.

Preserve the 100 ms Capture/Recall and 20 ms audit deadlines and
the 5% p99 non-inferiority checks, measured from original offers.
Compare batching against cap-one at the same backup setting, and each
backup arm against its own no-backup control. Report transaction count,
batch-size distribution, summed hold time, and both p99s even if a gate
fails. Require both ordinary shapes to improve or be non-inferior
before consideration, not just higher throughput. Run one clustered
race subset (correctness, not timing), directed duplicate/conflict,
cancellation, shutdown and before/after commit process cuts.
