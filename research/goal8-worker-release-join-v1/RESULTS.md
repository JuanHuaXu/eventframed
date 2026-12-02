# Goal 8: Seal work dominates the late Capture release window

Identical serving policy in all arms: verified cutoff pruning, rank before
payload hydration, live eight, staged full-backlog restart and background
audits. The ordinary arms passed both deadlines and the traced ordinary arms
did not encounter full capacity. Every race arm passed the first wave and all
400 resumed exact Recall deadlines:

| Race arm | Timely resumed Capture / 160 | Late ACKs | Busy |
| --- | ---: | ---: | ---: |
| Control 1 | 133 | 22 | 5 |
| Trace 1 | 141 | 19 | 0 |
| Trace 2 | 128 | 29 | 3 |
| Control 2 | 136 | 22 | 2 |

All 48 traced late ACKs initially found full capacity and saw an eight-row
physical retirement before admission finished. They shared 21 distinct
markers across the two processes. Sealing was the largest phase from first
full check to first marker in 39/48 late waits, reclaim in 9/48. By contrast,
reclaim was largest in 22/25 timely waits that initially found full capacity.

| Late-ACK overlap with first-full to first release | Trace 1 | Trace 2 |
| --- | ---: | ---: |
| Window median | 57.98 ms | 70.24 ms |
| Seal median | 31.43 ms | 33.31 ms |
| Seal publication median | 9.21 ms | 10.12 ms |
| Reclaim median | 22.38 ms | 15.50 ms |
| Within reclaim: batch owner held, median | 13.66 ms | 14.04 ms |
| Within hold: native delete, median | 3.77 ms | 4.35 ms |
| Within hold: marker commit, median | 0.15 ms | 0.15 ms |

Medians are not additive. Spans include scheduling and overlap is not a
counterfactual latency saving. All 73 resumed post-wakeup rechecks overlapped
zero measured batch-reclaim owner holds. This does not rule out other owner
holders, nor was reclaim free before notification. Three queue-full
refusals had no intervening marker and are scored separately. Of the 48
late ACKs, 25 were already late at receipt-ready and 23 were definitely
ready in time. The traced counts straddled the two control counts, so
this design does not establish probe non-inferiority or an overhead effect.

The inherited parity, exact receipt replay, image-cap, crash, and audit
completion guards passed in both builds. Both runs of the targeted Go
suite passed, with no race report. Observed exit-to-first-fresh-ACK was
116--119 ms across race arms; this is descriptive, not a restart bound.

**Decision: no baseline change.** Prioritize the serial work within live
eight-row sealing before changing waiter policy or the marker commit.
Split the seal span into source gathering, private image construction,
prepared-image adoption, and the final verification/manifest work. Test
only a change supported by that split, preserving source revalidation and
startup. The older off-lock source move and one-slot pipeline did not
restore the deadline; do not simply replay either as a rescue.
