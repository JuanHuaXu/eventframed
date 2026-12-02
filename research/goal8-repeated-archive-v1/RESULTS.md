# Goal 8: Repeated archive reuse meets the mixed fixture with cutoff pruning

All twelve initial blocks used the same three eight-row append slots.
Every block retained 168 events (eight seeds and 160 new receipts),
completed ten archive cycles and all 50 audits, and recovered the exact
state after clean close and reopen. All Captures passed 100 ms in both
builds. Ordinary vector Recall met 400/400 in every block. The race
blocks exposed excessive native search fan-out:

| Base race policy | Timely Recall / 400 | Successful Recall p99 | Whole maintenance cycle p50 |
| --- | ---: | ---: | ---: |
| Serial | 301, 333 | 263.24--269.09 ms | 293.48--295.22 ms |
| Batch | 348, 351 | 207.58--208.37 ms | 189.59--189.98 ms |
| Batch + spare | 342, 343 | 228.76--254.27 ms | 209.87--211.47 ms |

Batching lowered full cycle time. The prepared spare did not help full
cycles when preparation was charged to the same worker. It needs a
different scheduling policy or should be omitted from the next design
comparison. The batch-plus-pruning combination without a spare has
not yet been measured here.

## Design follow-up: cutoff pruning

With batch and spare fixed in all arms, exclude only files containing
no eligible row in the request's pinned manifest. Keep the exact
membership check on the combined search result. Mirror two controls
and two candidates per build:

| Race policy | Timely Capture / 160 | Timely Recall / 400 | Recall p99 | Files skipped |
| --- | ---: | ---: | ---: | ---: |
| No pruning 1 | 160 | 355 | 208.90 ms | 0 |
| Pruning 1 | 160 | 400 | 45.80 ms | 1,742 |
| Pruning 2 | 160 | 400 | 42.24 ms | 1,741 |
| No pruning 2 | 160 | 338 | 228.78 ms | 0 |

The two no-pruning race controls refused one and three Recalls; neither
candidate refused an offer. All ordinary follow-up blocks passed both
deadlines. All follow-up audits completed (50/50 in each block); candidate
race audit age p95 was 11.11--12.43 ms versus 10.88--12.05 ms in controls.
The peak was 14 native paths, including staging; byte growth was not
bounded by that count. Clean checked reopen in the race candidates was
102.23--105.72 ms versus 99.83--103.69 ms in controls. These measurements
do not establish startup non-inferiority.

**Decision: retain repeated reuse and exact cutoff pruning for the next
integration, no shipping baseline change.** This is a 4-second, single
wave storage harness with real native vector searches, a simple audit
worker and pinned eligibility checks. It is not the daemon endpoint,
ranking equivalence to full Recall, a crash restart, a power-loss test,
or sustained compaction of already-retained archives. Next compare
batch-plus-pruning without prep, and exercise two-wave daemon admission
with full Recall/audits, exact process-death replay, and exit-to-first-ACK
against the shipping-style controls. Both ordinary and race Go suites
passed; the matched follow-up is design evidence, not independent
confirmation.
