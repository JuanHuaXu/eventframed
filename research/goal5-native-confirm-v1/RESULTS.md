# Native exact shortcuts confirm better high-load Recall but lose timely audits

Both test builds passed receipt, reopen, journal, cutoff, duplicate
and audit accounting checks on all fresh schedules. Every resumed
wave met 160/160 Capture deadlines. The exact shortcuts used the
same implementation and gates as the preceding native study.

| Build | Recall/s | Seed | Timely Recall original / exact | Returned-packet p99 original / exact | Timely audits original / exact | Joint pass |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Ordinary | 100 | 2309 | 400 / 400 | 13.77 / 16.73 ms | 272 / 273 | No |
| Ordinary | 100 | 2339 | 400 / 400 | 16.94 / 15.00 ms | 273 / 275 | Yes |
| Ordinary | 200 | 2351 | 800 / 800 | 32.11 / 26.34 ms | 283 / 300 | Yes |
| Ordinary | 200 | 2381 | 800 / 800 | 37.59 / 19.14 ms | 275 / 305 | Yes |
| Race | 100 | 2309 | 394 / 398 | 62.51 / 55.01 ms | 110 / 161 | No |
| Race | 100 | 2339 | 397 / 399 | 63.66 / 51.24 ms | 91 / 167 | No |
| Race | 200 | 2351 | 143 / 400 | 187.82 / 153.69 ms | 18 / 4 | No |
| Race | 200 | 2381 | 199 / 438 | 187.45 / 148.66 ms | 13 / 3 | No |

The ordinary arm passed 3/4 fresh pairs; the other missed the
relative packet-p99 guard despite complete endpoint deadlines.
The race arm passed 0/4 absolute gates. At 200/s it improved
timely Recall by 239-257 offers and reduced refusals to 103-105
from 204-218. This did not replicate the initial 747/800 exact
result on these schedules. Both high-rate race pairs lost substantially
more timely audits than allowed. The same-cutoff proof and terminal
audit counts held; the latency tradeoff was not a correctness failure.

On the fresh exact race runs, restart-to-ready was 86.53-89.39 ms
and ready-to-first-ACK was 10.87-11.56 ms. Three first ACKs met
100 ms; the remaining one was 100.95 ms. Archived verification
took 25.07-26.61 ms as a nested startup phase. The time ranges
are not additive by endpoint, and do not establish that the
shortcut caused restart variation. The two original exact race
runs also missed the first-ACK gate.

**Decision:** retain the foreground component, not a baseline move.
Compare a bounded audit opportunity or capacity reservation under
matched foreground load before promotion; do not hide audit loss
behind more timely foreground packets. Keep the restart gate and
measure exact sealed-archive verification separately. There is no
shipping, power-loss or agent-utility conclusion.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`. Rescore the raw or
compressed logs with `node score.mjs EVIDENCE_DIRECTORY`.
The runner removes its disposable Go build cache.
