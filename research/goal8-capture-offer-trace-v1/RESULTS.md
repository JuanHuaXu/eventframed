# Goal 8: Resumed Capture misses are mostly upstream of publication

The fixed serving policy used post-lock exact witness reuse in all
arms. Every traced fresh offer joined exactly once to a server row:
192 per arm, 768 across both builds. Duplicate-replay checks were not
traced. All ordinary arms and all first-wave arms met both deadlines.

| Resumed race arm | Timely ACK / 96 | Late ACK | Busy, budget / queue full | Timely valid Recall / 400 |
| --- | ---: | ---: | ---: | ---: |
| Control 1 | 67 | 18 | Not joined (11 total) | 400 |
| Trace 1 | 69 | 11 | 10 / 6 | 400 |
| Trace 2 | 59 | 25 | 6 / 6 | 400 |
| Control 2 | 67 | 17 | Not joined (12 total) | 400 |

For 22 of the 36 traced late ACKs, even the lower bound on the
time at which the writer obtained its durable receipt was already
past 100 ms. For the other 14, the upper bound was below 100 ms;
subtracting the measured publication span also puts those 14 below
100 ms. That subtraction is not a counterfactual performance claim.
The 28 busy captures had no committed receipt in the writer and
never entered publication. Of 64 total misses, 50 therefore cannot be
rescued by shortening the same request's publication phase alone,
holding earlier timings and admission outcomes fixed.

Every traced late ACK encountered a full append queue before admission.
Median late-ACK admission was 106.7 and 108.6 ms. The median
between-attempt capacity/policy interval was 61.0 and 53.9 ms;
append-owner wait was 27.6 and 39.3 ms; append work was 10.7 and
10.4 ms. These are separate cohort medians, not additive terms of a
median request. Capacity/policy was the largest measured phase in
27 of 36 late ACKs, append-owner wait in seven, and publication in
two. Not all admitted capacity waiters were late: 15 and 18 were
on time in the two traced runs.

All acknowledged Captures retired and replayed exactly, live Recall
results met their cutoff checks, and active images stayed at or below
20. Every accepted audit completed. Race traced audit p95 age was
85--89 ms versus 93--98 ms in controls, with 289--312 versus 304--313
accepted. Race trace exit-to-ready was 103--106 ms versus 93--103 ms.
This small diagnostic varied in both directions and does not
establish tracer neutrality or a production latency estimate. Guards
passed in both builds with no race report.

**Decision: no baseline change.** Prioritize getting physical append
slots back and reducing owner contention during pressure. Before
choosing a narrower optimization, time each reclaim release against
the waiting offers and distinguish a genuinely full physical lane from
logical-credit and lock delays. Earlier capacity fairness and credit
results came from different load stages; do not assume that enlarging
the append cap preserves recovery or resolves the resumed bottleneck.
