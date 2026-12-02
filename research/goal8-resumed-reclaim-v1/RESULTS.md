# Goal 8: Resumed reclaim is dominated by more pin retries

The diagnostic replay used the same two waves and the same policies
as `2a2146c5`. Uninstrumented results are retained in that checkpoint.

| Race-build measurement, range across four arms | Wave one | Wave two |
| --- | ---: | ---: |
| Sampled placed rows | 94-100 | 74-78 |
| Reclaim worker time per sampled row | 6.50-7.01 ms | 9.99-10.76 ms |
| Pin backoff per wave | 178-205 ms | 310-345 ms |
| Pinned pair/four attempts | 83-99 | 149-157 |
| Native storage commit, mean per completed delete attempt | 3.39-3.84 ms | 3.54-3.85 ms |
| Median wait among Captures admitted after waiting | 19.6-40.3 ms | 71.0-81.4 ms |

These ranges are across four observations per wave in the instrumented
fixture. The windows use operation start, and wave one can include old
backlog placements. The fixed 2 ms sleep includes scheduler overshoot.
Its duration measures time spent after a pin refusal, not time proved
unnecessary: some readers were still live. Router sweep did not grow
consistently; native commit cost was close across waves. Ordinary
reclaim per row remained about 2.55-2.90 ms.

All ordinary offers met their deadlines with exact Recall and replay.
All first-wave race Captures and all race Recalls passed; only 56-68
Captures in the second race wave met 100 ms. Active images never
exceeded 20. The installed guards passed with exact retirement and
replay for all ACKs, and no race reports. This replay was diagnostic,
not a new policy comparison against uninstrumented timings.

**Decision: no baseline change.** Test waking the placement waiter
when a retired route's final reader exits, alongside the existing pin
checks and a bounded fallback for releases outside the router.
Signal reader quiescence, not just pin deletion: the sweep that
follows the wake is what drops the append lease. Take the wake
witness before the attempt to avoid a lost release. Compare a
notification candidate against the old polling policy and an
equally short polling control so wake behavior is distinguishable
from simply raising retry frequency. Verify cancellation,
reclamation safety, both load waves, and terminal exactness.
