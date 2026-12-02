# Goal 8: Cutoff-aware append release is not a serving rescue

The two-wave full-backlog fixture compared the original lease and
cutoff-aware release separately in historical-only and mixed traffic.
Each policy/workload/build combination ran twice.

| Resumed race workload and policy | Timely Capture / 96 | Eventual ACK / 96 | Sampled pin backoff |
| --- | ---: | ---: | ---: |
| Historical control | 62, 56 | 79, 79 | 232-271 ms |
| Historical lease | 67, 51 | 84, 84 | 0, 0 ms |
| Mixed control | 44, 50 | 74, 74 | 296-320 ms |
| Mixed lease | 62, 52 | 79, 75 | 190-238 ms |

Historical candidates released 131-135 append leases over both waves;
mixed candidates released 91-92. Every resumed race Recall was exact
and timely. All ordinary Capture/Recall deadlines passed in both
waves. No race arm passed both waves' Capture gates. The two
historical candidates met the first-wave Capture gate but not the
second; cutting sampled backoff to zero was insufficient. Mixed
candidate arms had better point counts but still missed the gate.

Every ACK retired and replayed exactly. The guard verified that
equal and unknown cutoffs, incompletely tracked readers and current
routes keep append pins. With only a sufficiently old retired reader,
the append copy became reclaimable, its exact historical search held,
and the sealed pin remained. In the race candidate runs every observed
completed audit (311-395 per arm) corresponded to a detached input
use. Historical old-cut validation and live positive controls passed.
Active images stayed within 20; no race reports.

**Decision: no baseline change.** Keep this as an append lease
correctness and contention result. Historical candidate logs show
about 1.05-1.16 seconds summed in sealing and 0.34-0.35 seconds in
reclaim across completed steps in the resumed 2.475-second window.
These are occupancy sums, not end-to-end causal shares. Validate the
remaining throughput budget per placed row and compare overlapped
seal preparation or bounded batch formation against the same
two-wave workload. Do not assume the fixture's historical/live mix
or detached audit contract outside this prototype.
