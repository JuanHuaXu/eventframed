# Early refusal saved work; the high watermark failed serving

Two matched synthetic 24-second waves per policy offered 40
Captures/s, 100 Recalls/s, and 12 audits/s. Each wave rotated 40
times; backup arms offered 24 pairs. The two arrival seeds were
reused from the part-pressure failure, not held-out confirmation.

| Seed | Policy | Verified restores | Capture p99 | Recall p99 | Audit p99 | Capture / Recall / audit deadline misses |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 414197 | Rotate, late refusal | 19/24 | 56.62 ms | 74.07 ms | 12.98 ms | 0 / 2 / 0 |
| 414197 | Rotate, early refusal | 19/24 | 49.80 ms | 59.39 ms | 21.65 ms | 0 / 0 / 6 |
| 414197 | Fixed merge, backup | 24/24 | 55.46 ms | 56.26 ms | 10.05 ms | 0 / 0 / 0 |
| 414197 | Watermark, no backup | N/A | 58.01 ms | 58.48 ms | 6.99 ms | 0 / 0 / 0 |
| 414197 | Watermark, backup | 24/24 | 57.67 ms | 75.55 ms | 30.94 ms | 0 / 7 / 6 |
| 786433 | Rotate, late refusal | 19/24 | 42.85 ms | 73.97 ms | 8.71 ms | 0 / 7 / 0 |
| 786433 | Rotate, early refusal | 19/24 | 55.58 ms | 70.89 ms | 15.32 ms | 0 / 1 / 0 |
| 786433 | Fixed merge, backup | 24/24 | 46.53 ms | 50.09 ms | 16.12 ms | 0 / 0 / 0 |
| 786433 | Watermark, no backup | N/A | 42.87 ms | 46.93 ms | 17.44 ms | 0 / 0 / 0 |
| 786433 | Watermark, backup | 24/24 | 49.95 ms | 114.04 ms | 18.08 ms | 0 / 29 / 0 |

The same ten over-budget offers returned in 10.27-17.09 ms with
preflight versus 216.20-253.34 ms after late rejection, measured
from backup call start. The early path did not create a backup stage
or call the corpus clone. Restore coverage did not increase and
serving effects were mixed. The directed boundary control checks
32 versus 33 parts, including the pending-predecessor count.

Each backed-up watermark wave published five merges instead of ten;
it ended with 25 frozen parts instead of ten. The fewer merges did
not reduce summed build time (760-804 ms versus 656-752 ms on the
fixed schedule). Both backed-up watermark waves failed the absolute
deadline gate and the relative p99 guards against both controls.
An observed interval overlap can guide profiling, but does not
identify the cause of serving delays.

The clustered six-second race replay reported no race and all
four backup arms restored 6/6 pairs. It never reached the
27-part threshold, so it does not exercise a watermark-triggered
merge under instrumentation; the fixed policy did merge.
The instrumented arms missed foreground deadlines and do not
qualify release latency. The early admission control passed in
both builds. A preparation attempt stopped on a source-anchor
assertion before measurement; the saved logs contain the
completed ordinary and race waves.

**Decision:** retain early refusal as an admission component and
keep fixed compaction as the recovery control for this pressure
fixture. Do not promote watermark scheduling or change the serving
baseline or release defaults. Profile part verification, archive
cloning, and durability work separately before changing cadence.

Re-score with `node score.mjs | diff -u summary.json -` and check the
scorer's negative controls with `node --test score.test.mjs`.
