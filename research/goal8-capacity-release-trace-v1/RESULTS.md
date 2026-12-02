# Goal 8: Retirement timing, not notification delivery, limits admission

Matched trace and control arms kept the same staged restart, exact view
reuse, one-slot seal pipeline and audits. Each trace joined 192 offers to
the occupancy read under the owner lock, capacity wakeups, and the
retirement-marker stream. Every marker count reconciled with startup's
eight rows and the two waves' retired ACKs.

| Resumed race arm | Timely Capture / 96 | Late ACK | Busy (budget / queue full) | Timely valid Recall / 400 |
| --- | ---: | ---: | ---: | ---: |
| Control 1 | 67 | 14 | 15 total, not joined | 400 |
| Trace 1 | 64 | 20 | 5 / 7 | 400 |
| Trace 2 | 66 | 18 | 7 / 5 | 400 |
| Control 2 | 69 | 15 | 12 total, not joined | 400 |

Both ordinary trace arms had no full checks. The race traces saw two
full checks each in wave one and 44 and 36 in wave two. Every full
check hit both limits: eight non-retired rows, with logical and
physical accounting coupled in this arm. This is not a comparison
against decoupled credit. Releasing only a logical credit at the same
physical cap cannot admit a Capture while that physical cap stays full.

| Resumed race cohort, traced arms | Timely ACK after wait | Late ACK |
| --- | ---: | ---: |
| Offers | 12, 6 | 20, 18 |
| Full check to first new retirement, median | 19.0, 21.4 ms | 60.5, 55.0 ms |
| Wake to next occupancy check, median | 20.3, 22.0 ms | 19.1, 23.1 ms |
| Retried but still full | 0, 0 | 0, 0 |

The p95 from a retirement marker to the next notification was 26--34
microseconds in race runs. Of 38 late ACKs, eight were already beyond
the deadline by the first observed retirement even under the conservative
offer-time lower bound. None of the 12 wait-budget expirations saw a
retirement or wake before admission returned. The 12 queue-full
refusals also saw no retirement during their much shorter observation
interval; they did not hold a waiter slot. Post-wake time includes
scheduling, owner-lock acquisition, and the manifest check. Zero refills
at the tested next checks is not proof of fairness for other workloads.

All ordinary runs and all first waves met the serving deadlines. All
Recall results passed the tested cutoff checks and arrived on time. All
accepted audits completed, every ACK retired and replayed exactly, and
peak images stayed within 20. No race reports. This is a small
instrumented synthetic diagnostic, not a production latency estimate.

**Decision: no baseline change.** Do not tune wakeup policy against
these results. Test an earlier durable physical release or bounded
append headroom next. Treat headroom as a burst buffer, not steady-state
throughput: require a longer resumed load and a true full-backlog
process-death test at any larger cap before considering promotion.
