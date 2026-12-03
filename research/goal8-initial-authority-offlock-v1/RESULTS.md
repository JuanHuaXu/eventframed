# Initial authority off-lock improved all matched Recall tails, but missed steady gates

The actual Capture, Recall and historical-audit handlers met all
ordinary absolute deadlines in all sixteen waves. All three backup
arms sealed and restored 24/24 offers on time with the exact checked
native corpus and receipt boundaries.

| Ordinary rotation phase, 12 per generation arm | Final-only off-lock median / max | Both off-lock median / max |
| --- | ---: | ---: |
| Initial receipt-lock hold | 12.54 / 13.45 ms | 0.33 / 1.09 ms |
| Initial durable publication | 12.10 / 12.75 ms | 11.96 / 12.72 ms |
| Predecessor validation | 9.38 / 19.46 ms | 7.62 / 17.80 ms |
| Final receipt-lock hold | 0.001 / 0.002 ms | 0.001 / 0.002 ms |
| Final durable publication | 8.82 / 12.43 ms | 8.70 / 13.75 ms |

Whole rotation median was 37.27 versus 35.67 ms. The largest
observed backup outer fence fell from 8.07 to 4.33 ms. The
durable work was not removed: new receipt writes can still wait
for it, but the directed Store waiter released the corpus and
journal locks before waiting. A backup captured while that write
was paused restored the predecessor without the later receipt.
Process cuts before and after initial publication preserved the
acknowledged set and did not invent a successor receipt.

| Profile | No-backup Recall p99 | Final-only off-lock | Both off-lock |
| --- | ---: | ---: | ---: |
| Steady 669241 | 11.90 ms | 13.73 ms | 12.56 ms |
| Steady 905417 | 11.48 ms | 17.52 ms | 14.27 ms |
| Clustered 669241 | 51.49 ms | 51.26 ms | 43.52 ms |
| Clustered 905417 | 44.39 ms | 44.87 ms | 43.97 ms |

Both generation arms and timed single-sidecar passed 2/4
ordinary joint gates, the two clustered profiles. The new
path improved Recall p99 against its paired generation control
in all four profiles and Capture p99 in three. It still did
not pass either steady relative gate. These same-seed matched
witnesses are not an independent confirmation of serving tails.

The clustered race replay reported no data race and restored
6/6 on time in all three backup arms. Its no-backup control
missed 138 Capture and 474 Recall deadlines, so these runs
qualify the checked recovery behavior, not serving performance.

**Decision:** keep both-off-lock as the candidate for the next
generation screen; do not promote a baseline. Confirm on untouched
seeds, instrument receipt retries and commit queues, and distinguish
the remaining required successor-write pause from journal I/O.
No runtime or production change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
