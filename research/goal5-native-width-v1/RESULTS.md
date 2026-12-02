# Four shared workers reduce queuing but do not clear the joint gate

Exact receipt recovery, cutoff and journal validation, and audit
accounting passed for all 18 waves. Each resumed wave met 160/160
Capture deadlines. Only the dispatch width of the isolated
harness changed; the daemon API and persistence did not.

| Build | Schedule | Timely Recall (of 800), 3 / 4 / 6 | Recall packet p99 ms, 3 / 4 / 6 | Timely audits, 3 / 4 / 6 | Joint pass |
| --- | ---: | --- | --- | --- | --- |
| Ordinary | 2683 | 800 / 800 / 800 | 18.35 / 14.86 / 15.07 | 307 / 311 / 309 | Both |
| Ordinary | 2699 | 800 / 800 / 800 | 7.14 / 8.64 / 17.71 | 317 / 318 / 308 | Neither |
| Ordinary | 2711 | 800 / 800 / 800 | 21.92 / 23.13 / 8.00 | 301 / 309 / 317 | Both |
| Race | 2683 | 632 / 797 / 776 | 162.43 / 81.07 / 81.84 | 169 / 161 / 146 | Neither |
| Race | 2699 | 709 / 795 / 790 | 121.31 / 98.88 / 77.90 | 177 / 154 / 137 | Neither |
| Race | 2711 | 631 / 791 / 790 | 132.27 / 96.93 / 82.09 | 169 / 154 / 139 | Neither |

In the race build, four workers cut packet dispatch-wait p99
from 104-136 ms to 53-75 ms and queue refusals from 24-50 to
0-1. Live Recall still missed the deadline or conflicted in
each four-worker wave; all 400 historical Recalls were timely.
At six workers, queuing fell further, but all three race pairs
had higher handler p99 than at four workers. Terminal conflicts
rose from 3/1/2 at four to 24/10/10 at six. Audits and Capture
tail also regressed; six workers are not a stronger rescue.

The four-worker arm missed the race Capture p99 guard in the
first two schedules (48.03 vs 37.80 ms and 41.68 vs 36.85 ms).
Its first ACK exceeded 100 ms on schedule 2699 (101.548 ms),
and the last two schedules missed the relative audit guard.
Stage percentiles are descriptive and not additive. The trace
does not separate CPU scheduling from lock waiting throughout
the handler, or establish the cause of snapshot conflicts.

**Decision:** keep four workers as a load-harness comparator,
not a baseline change. Retire further widening alone. Examine
the exact journal motion work while holding the archive lock:
it currently constructs a map for every receipt even when only
a short suffix could have moved. Test suffix parity including
cutoff equality, missing revisions and changed semantic epochs
before timing it at fixed four-worker load. Keep restart,
durability, and both Recall classes in the gate. This is not
production or downstream utility evidence.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` and rescore archived
logs with `node score.mjs .`. The runner removes its Go cache.
