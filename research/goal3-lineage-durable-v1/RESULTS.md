# Manifest booking and budget survive lost acknowledgments

All six process-cut cases passed under Go race instrumentation:
one or eight roots, killed after staging, after commit but
before acknowledgment, or after acknowledgment. Staged entries
reopened absent. Committed entries reopened with exactly their
root ownership and debit, and retries charged zero. The
wrong-scope, unactivated ledger, conflicting same-generation,
old generation, expiry, and 129th-or-later budget cases failed
closed. Over-budget batches were rolled back.

| Run order | Singleton mean per root | Eight-ready mean per root | Eight-ready group p95 |
| --- | ---: | ---: | ---: |
| Initial forward-order pilot | 166.71 us | 13.00 us | 122.54 us |
| Forward order | 97.83 us | 13.24 us | 124.17 us |
| Reversed order | 131.45 us | 19.77 us | 225.63 us |

Values are medians of five runs (96 booked roots each), using
WAL and FULL sync. Batching reduced per-root timing by 6.65x
to 7.39x in the two final orderings. Group p95 does not
include collecting a batch. No remote attestation, verifier
execution, loss of power, or agent traffic was tested.

**Decision:** accept durable root ownership and quota debit
as isolated components. Keep ready grouping as a cost
reference, not a waiting policy or a serving baseline.
The ledger does not ensure an external verifier ran exactly
once, nor does it establish that two roots are independent.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` and
`node score.mjs EXISTING_OUTPUT_DIRECTORY/cost.txt`.
The pilot and both orderings are archived.
