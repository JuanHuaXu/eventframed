# Goal 8: The native checkpoint dominates eight-row image close

Under the same staged restart and sustained 40 Capture/s, 100 Recall/s load
with background audits, all ordinary runs met both deadlines. All race arms
met every first-wave Capture and both Recall deadlines. Resumed race Capture
still missed its 160/160 target:

| Arm | Timely / 160 | Late ACKs | Busy |
| --- | ---: | ---: | ---: |
| Control 1 | 121 | 33 | 6 |
| Trace 1 | 135 | 23 | 2 |
| Trace 2 | 127 | 30 | 3 |
| Control 2 | 128 | 27 | 5 |

Every late ACK in the two traced race arms saw a physical release before
its admission ended. There were 22 distinct release markers for 53 late ACKs.
Fifty of those waits overlapped a private image close; checkpoint was the
largest close subphase for all 50. Five busy refusals had no release marker
before admission ended. They are excluded from the late-ACK row.

| Full synchronous eight-row close, median | Race trace 1 (10) | Race trace 2 (11) |
| --- | ---: | ---: |
| Private image close | 8.66 ms | 7.81 ms |
| Native checkpoint | 8.38 ms | 7.56 ms |
| Snapshot encode/append | 0.15 ms | 0.14 ms |
| Metapage and catalog write plus first sync | 4.21 ms | 3.27 ms |
| Header read/write plus second sync | 3.96 ms | 3.93 ms |
| Database close time outside engine | 0.17 ms | 0.15 ms |

The engine performed a checkpoint for all 21 eight-row closes. None ran
optional file compaction. The ordinary traced two-row closes likewise had
8.09--8.23 ms median checkpoint time and no compactions. The two write-and-sync
stages dominate; the trace does not separately time the writes and sync
syscalls. Per-column medians are not an additive breakdown and overlapping
request intervals are not independent images.

Both targeted suites, process-death and exact replay guards, image limits
and accepted audit completion passed. There were no race reports. The
observed race exit-to-first-fresh-ACK range was 113.5--125.7 ms; neither a
restart bound nor equivalence of traced and control latencies is established.

**Decision: no baseline change.** Removing optional compaction would not
address this cohort. Test one final sync only for an exclusively owned,
unpublished private image, against the existing two-sync checkpoint.
Before that barrier, original rows must remain authoritative and a killed
builder may leave only an unreferenced image. Propagate failed finalization
and close errors, independently reopen and verify the candidate before any
manifest update, and never take this path for an active or referenced
database. Test interruption before the final sync, after it but before
publication, and across publication; check restart, exact replay and output
parity as well as serving. The single-sync proposal is untested, and even a
successful process-death test would not establish power-loss durability.
