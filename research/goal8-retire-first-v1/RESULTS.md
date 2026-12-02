# Goal 8: Deferring seal lookahead under pressure reduces throughput

Both policies used the same eight-slot cap and required noncanonical
fallback. Every ordinary arm passed both waves, never triggered
prefetch deferral, and used the 2+4 fallback at the image cap.

| Race arm | Timely Capture / 160 | Eventual ACK / 160 | Timely valid Recall / 400 | Prefetch deferrals (resumed / both waves) | Sampled reclaimed rows (resumed) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 95 | 128 | 399 | 0 / 0 | 120 |
| Retire 1 | 75 | 114 | 387 | 16 / 16 | 106 |
| Retire 2 | 78 | 116 | 400 | 16 / 22 | 106 |
| Control 2 | 85 | 121 | 400 | 0 / 0 | 112 |

The 13 late Recalls in the first candidate all returned valid HTTP
200 responses. Every race first wave had 96/96 timely Captures.
Every acknowledged write retired and replayed exactly and every
accepted audit completed. Active images stayed at or below 20.
Both race candidates adopted 14 prepared images across both waves,
versus 34--36 in controls.

Sampled race resumed reclaim totaled 1.10--1.18 s in candidates
versus 1.32--1.41 s in controls. Those totals include different
row counts. Per sampled row, reclaim was 10.39--11.18 ms versus
11.01--12.58 ms; pin backoff was 3.30--4.19 ms versus
3.63--4.18 ms. The measurements do not isolate the causal cost
of private preparation. They show that lower total sampled
reclaim time did not translate into more placements or timely
ACKs. Race exit-to-first-fresh-ACK was 118.3--118.8 ms versus
119.8--128.1 ms, but the small sample does not establish restart
non-inferiority across builds.

The new guard verified the pressure trigger, nonblocking cancellation
decision, cleanup and uncontended fallback. Existing receipt, pipeline,
and required/idle process-death guards passed in both builds; no race
report. The raw logs and scorer reproduce all eight arms.

**Decision: reject this scheduling policy; no baseline change.**
Do not serialize preparation and reclaim merely because Captures are
waiting. Next test amortizing more physical retirements per durable
commit when the rows are already ready. Do not wait to fill a larger
batch, increase append capacity, or weaken marker/pin checks. Require
new process-death coverage at any expanded batch width before adoption.
