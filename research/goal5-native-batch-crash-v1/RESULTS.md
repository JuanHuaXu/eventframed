# Active batch recovery passes; restart budget remains tight

All eight process kills per boundary (four ordinary and four
race) reached the declared marker and signal. The fresh fixture
had two acknowledged Captures and one actual three-row batch.

| Cut | Runs passed | Journal rows before retry | Rows after exact and conflicting retries |
| --- | ---: | ---: | ---: |
| Staged, transaction uncommitted | 8/8 | 0 | 3 |
| Committed, before worker replies | 8/8 | 3 | 3 |
| After all three success replies | 8/8 | 3 | 3 |

Both Capture receipts reopened in every trial and recognized
duplicate requests. Committed journal bodies matched byte for
byte; changed retries conflicted. This is bounded process-death
evidence for the test adapter, not a power-loss qualification.

The separate loaded 104-receipt test used 40 Captures/s and 200
Recalls/s with audits enabled; all 160 Captures met 100 ms in
every wave. Both ordinary batch pairs passed the combined gate;
neither race pair did.

| Race schedule | Arm | Timely Recall (of 800) | Exited-to-entry ms | Entry-to-ready ms (child) | Ready-to-first-ACK ms | First ACK ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 2879 | Direct | 788 | 39.97 | 52.72 | 9.11 | 101.81 |
| 2879 | Batch | 794 | 39.38 | 51.46 | 13.62 | 104.46 |
| 2897 | Direct | 799 | 38.60 | 51.71 | 8.36 | 98.70 |
| 2897 | Batch | 795 | 38.74 | 51.01 | 10.80 | 100.55 |

Within the child startup interval, archive open/recovery took
48.65-50.37 ms, including 25.64-26.53 ms of sealed archive
verification. These spans are nested. First Capture needed one
attempt per run; it waited 48-59 microseconds for dispatch and
spent 8.30-13.53 ms in the handler path. Both batch runs missed
first ACK even though every resumed Capture met its own
offer-to-reply deadline. No attempt pressure or queue delay
explains the first Capture here. Parent markers include process
launch/runtime entry and pipe observation; they are not a measure
of archive I/O alone or a deployed daemon startup estimate.

**Decision:** retain the active-batch process-death proof and the
timing split. No baseline change. Next, isolate the cost of the
sealed archive proof or compare a faster exact verifier at the
same startup boundary, keeping corruption detection, acknowledged
receipts and handler load intact. Do not move readiness ahead of
verification or relax the 100 ms gate.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`; rescore the archived
logs with `node score.mjs .`. The runner removes its own Go cache.
