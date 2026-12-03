# Charged prewarm transfers to competing traffic, with local costs

Eight 24-second historical waves used the same hardened decision and
receipt paths. Capture and live Recall ran at 40/s and 100/s with their
entire offer streams 950 ms earlier than in the quiet-lead fixture. That
started foreground work before the plan and left a short historical-only
tail. Historical demand remained 12/s. Both arms received the same plan
45 ms before origin, due 5 ms before origin; only one arm built the view.
No measured offers were deferred or dropped from the analysis.

| Seed | Clock | Plan charge ms | Overlapping Capture / live Recall | History p99 ms, lazy / warm | History misses of 288, lazy / warm | Full gate |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 92271407 | Aligned | 30.24 | 4 / 10 | 22.71 / 23.79 | 16 / 10 | Fail |
| 92271407 | Shifted | 31.50 | 4 / 10 | 16.42 / 19.93 | 0 / 2 | Fail |
| 118748728 | Shifted | 15.34 | 1 / 2 | 18.36 / 15.32 | 1 / 0 | Pass |
| 118748728 | Aligned | 16.68 | 1 / 3 | 40.68 / 36.67 | 19 / 14 | Fail |

All four builds were ready within the charged 40 ms budget with foreground
work actually in flight. Before the -45 ms plan offer, every arm had
completed 36 Captures and 90 live Recalls. The plan-window CPU delta was
22.30--64.86 ms of process-wide user and system CPU, not exclusive prewarm
CPU. Each enabled view retained 720 rows and about 1.42 MB of charged native
and encoded-payload bytes, not total RSS.

Historical misses fell from 36 to 26 of 1,152, and misses in the opening
triplet fell from five to zero. Two pairs improved historical p99 and
passed the relative gate; only one passed the absolute gates too. The
other shifted lazy control had zero misses, and prewarming added two.
Both clocks met 100 ms for every Capture, live Recall and restart, but
the nearby foreground cost was visible even without deadline misses:
on the first two treatment waves, local Capture p99 worsened 13.75 to
35.74 ms and 7.21 to 32.10 ms; local Recall p99 worsened 32.91 to
50.42 ms and 23.40 to 46.90 ms. Each local estimate uses only four
Captures or ten Recalls. One-second audit completions fell 439 to 435.

All 7,680 acknowledged Captures replayed exactly, all returned journals
reopened, and 384 native and 192 extra pinned comparisons matched. The
separate race control parked an admitted plan behind the writer until its
deadline, then verified that it published neither a view nor decision or
receipt authority after release. The next ordinary demand still prepared
an exact view. This directed expiry test does not estimate how often a
production writer would cause a deadline overrun.

**Decision:** keep loaded readiness as a conditional component. Leave the
serving comparator and production untouched. Measure warm phase costs and
test an admission policy against both lazy and scheduled prewarm before
choosing when the preparation is worth the foreground contention.

Re-score with `node score.mjs | diff -u summary.json -`, check the scorer
with `node --test schedule.test.mjs`, and replay with
`sh run.sh EMPTY_DIR REPO`. Run the directed expiry and inherited race
controls with `sh run.sh EMPTY_DIR REPO race-control`.
