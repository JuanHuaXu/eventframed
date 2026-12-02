# Earlier audit starts recover freshness, not the joint gate

All 18 ordinary/race waves passed exact recovery of the 104
pre-crash receipts, duplicate and cutoff checks, packet journal
validation, and terminal accounting. Every resumed wave met
160/160 Capture deadlines. All arms ran the exact service paths.

| Build | Schedule | Timely Recall, 20 / 12 / 12+expiry (of 800) | Audits finished within 25 ms, 20 / 12 / 12+expiry | Expired in 12+expiry | Joint pass |
| --- | ---: | --- | --- | ---: | --- |
| Ordinary | 2411 | 800 / 800 / 800 | 270 / 300 / 304 | 0 | 12 only |
| Ordinary | 2441 | 800 / 800 / 800 | 297 / 308 / 312 | 0 | 12+expiry only |
| Ordinary | 2473 | 800 / 800 / 800 | 308 / 305 / 307 | 0 | Neither |
| Race | 2411 | 670 / 630 / 632 | 5 / 147 / 171 | 13 | Neither |
| Race | 2441 | 691 / 682 / 693 | 14 / 143 / 156 | 8 | Neither |
| Race | 2473 | 685 / 534 / 705 | 3 / 123 / 173 | 6 | Neither |

Against 12 ms FIFO, expiry improved both timely Recall (+2, +11,
+171) and timely audits (+24, +13, +50) on all three race schedules.
These are finite matched observations, not a confidence interval or
an estimate of downstream audit usefulness. The expiry branch never
discarded a job in ordinary runs, so ordinary differences do not
demonstrate a benefit from discarding late jobs.

Compared with 20 ms FIFO, every race treatment lost timely Recall in
at least one class even where its combined count rose: for expiry,
schedule 2441 lost seven live Recalls; schedule 2473 lost three
historical Recalls. No race arm met the absolute Recall target.
The expiry arm first ACK was 100.352, 99.282, and 101.836 ms.
The control first ACK was 96.780, 100.380, and 102.453 ms. The
scheduling assignment is applied to the resumed wave; these ACK
measurements do not isolate restart cost from early resumed work.

**Decision:** keep deadline expiry with earlier opportunities as
an overload research lead, but do not promote either policy. The
next test should bound admitted audit work before it competes with
Recall, keep the same upstream nomination stream and report rejected
and expired work separately. Compare on matched loads with both
Recall classes, restart and correctness gates intact. No agent
utility, production capacity, or power-loss conclusion.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` from this directory.
Rescore the archived logs with `node score.mjs .`; the output should
match `summary.json`. Archived timings are not expected to reproduce
bit-for-bit in a new benchmark. The runner removes its disposable Go
build cache.
