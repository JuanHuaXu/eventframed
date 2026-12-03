# Final authority publication no longer holds the receipt lock

Both generation arms used the same fair corpus gate and blocking
proof admission. All 24 backups per arm (including single-sidecar)
were restored on time with their exact checked corpus prefixes
and acknowledged pre-offer receipts. During a directed hold after
the final durable write, the successor acknowledged an additional
receipt while the in-memory state still blocked an early archive.
Process cuts on both sides preserved old and new receipts.

| Rotation phase, 12 ordinary per arm | Locked final publication, median / max | Off-lock final publication, median / max |
| --- | ---: | ---: |
| Initial receipt-lock hold | 12.79 / 13.47 ms | 12.72 / 14.80 ms |
| Initial publication inside that hold | 12.36 / 12.55 ms | 12.17 / 14.43 ms |
| Predecessor validation | 9.53 / 17.62 ms | 9.31 / 13.93 ms |
| Final receipt-lock hold | 8.63 / 12.40 ms | 0.001 / 0.003 ms |
| Final durable publication | 8.63 / 12.40 ms | 10.01 / 13.30 ms |

Whole rotation median was 37.52 ms locked and 38.81 ms off-lock.
Durability work was relocated, not removed. Peak measured backup
outer fence was still 8.08 ms locked and 8.91 ms off-lock.
The initial publication remained the largest measured locked
rotation phase; these durations do not allocate all foreground tails.

| Ordinary backup policy | On-time restored | Joint serving/backup profiles |
| --- | ---: | ---: |
| Single-sidecar timer | 24/24 | 1/4 |
| Locked final authority | 24/24 | 0/4 |
| Off-lock final authority | 24/24 | 1/4 |

Absolute failures appeared in different clustered profiles. Locked
final publication missed 2 Capture, 14 Recall, and 3 audit deadlines
in clustered seed 669241. Off-lock final publication missed 1
Capture and 7 Recall deadlines in clustered seed 905417. Both
no-backup profiles met absolute deadlines and had quite different
Recall p99 (76.59 and 42.83 ms). The screen does not establish
consistent improvement in serving tails from final publication alone.

The clustered race replay reported no data race and all three
backup arms restored 6/6 on time. The instrumented no-backup
control missed 136 Capture, 491 Recall and three audit deadlines;
these are correctness stress results, not ordinary latency evidence.

**Decision:** retain off-lock final publication as a correctness
and lock-occupancy component, not a baseline. Further work should
address the measured initial durable handoff rather than more
final-phase tuning, and validate with repeatable same-host controls
before judging serving p99. No runtime or production change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
