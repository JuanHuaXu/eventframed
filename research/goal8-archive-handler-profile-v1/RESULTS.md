# Goal 8: Loaded Recall queueing and audit starvation

All eight instrumented blocks recovered the same 104 receipts at the
post-commit process-kill cut and replayed every acknowledged record.
Successful Recalls retained the exact nomination count and a verified
durable journal. The resumed wave offered 160 Captures at 40/s and 400
Recalls at 100/s, with a 100 ms deadline measured from the original
offer. Both targeted Go suites passed; the serving gates did not.

| Build / policy | Exit to first ACK (ms) | Timely Capture / 160 | Timely Recall / 400 |
| --- | ---: | ---: | ---: |
| Ordinary eager | 71.68--76.63 | 160, 146 | 395, 367 |
| Ordinary staged | 41.53--44.05 | 160, 160 | 395, 397 |
| Race eager | 181.24--192.38 | 76, 128 | 13, 6 |
| Race staged | 141.80--142.44 | 71, 65 | 14, 6 |

In the race build, original-offer queue wait was the largest measured
top-level span for all 428 late successful historical Recalls and
101 of 109 late successful live Recalls. Across blocks, median
historical queue wait was 388--412 ms, versus about 2.5 ms for
nomination. Live nomination medians were 38.7--42.2 ms, largely
native search (38.0--41.4 ms). These are timings conditional on
returning a late packet, not percentiles over all offers. Race
blocks refused 237--253 Recall offers each. Nested timings are not
additive with the top-level phases.

The ordinary worker still found enough idle opportunities to start
186--212 audits per block during the scheduled four-second Recall
offer window. The race worker recorded 3,919--3,925 ticks with queued
work per block; every such tick encountered an active Recall, and
none started a job during that window. Each race block ended with
four stale jobs and zero completed audits.

**Decision: no shipping baseline change.** Keep staged readiness as
a relative startup win. Test admission or worker-capacity changes
with the original-offer denominator, and test bounded audit starts
separately while preserving snapshot validity and journal durability.
The probes measured this in-process synthetic handler workload; they
did not establish probe overhead, socket-level latency, or readiness.
