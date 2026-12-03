# Frozen-file syncs dominate traced part-pressure backup work

Two previously used 24-second synthetic seeds paired trace on and
off within each of two backup policies. Capture, Recall, and audit
offers stayed at 40/s, 100/s and 12/s. Both policies used the same
receipt, ownership, and archive checks. Post-callback timings do not
include the backup timer, archive fence acquisition, or offline restore.

| Seed | Traced policy | Frozen parts median / max | Post-callback p95 | Frozen-file sync sum | Receipt/layout checks sum | Frozen open/stat/clone/close sum |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 414197 | Fixed schedule | 6 / 11 | 132.47 ms | 660.95 ms | 610.10 ms | 43.35 ms |
| 414197 | Smaller-window watermark | 18 / 26 | 248.63 ms | 1,904.96 ms | 924.44 ms | 72.91 ms |
| 786433 | Fixed schedule | 6 / 11 | 176.07 ms | 808.04 ms | 697.55 ms | 30.59 ms |
| 786433 | Smaller-window watermark | 18 / 26 | 250.57 ms | 1,833.06 ms | 919.53 ms | 72.30 ms |

Each total is a sum across 24 successful archive calls, not seconds
of exclusive disk use. Named spans covered 98.69-99.72% of the
measured post-callback elapsed time by wave. Frozen-file syncs made
up 50.9-52.1% of timed execution in the two watermark waves, versus
25.3-25.5% for exact receipt and layout checks and about 2% for the
frozen clone phase. For each watermark wave's five slowest seals,
syncs still accounted for 47.5-53.4% of elapsed time. Fixed
compaction issued fewer frozen-file syncs and the category consumed
32.1-33.1% of timed execution. These spans include time waiting to
run and do not isolate filesystem, kernel, or hardware service time.

All 192 ordinary backups sealed by their deadline and later
restored the exact corpus and receipt cuts. Three of four paired
trace-on/off comparisons passed the perturbation screen. The
watermark pair on seed 786433 did not: trace-on Capture, Recall
and audit p99 were 198.38, 273.21 and 215.31 ms versus 97.33,
173.17 and 50.50 ms. Several trace-on waves were substantially
faster than their controls, so these single paired waves do not
establish a profiler overhead estimate or causally explain the
serving differences. Use the timings to choose an intervention,
not to predict the serving gain. A setup attempt failed at a stale
source anchor before it ran any measurements; the archived waves
use the corrected anchor in the restored handler.

Both six-second race controls restored all six archives and reported
no data race. The traced arm recorded every successful seal, and
the untraced arm emitted no trace. This was a fixed-period replay,
not a watermark serving qualification. The scorer's negative
controls rejected a leaked trace, a missing successful trace and
overlapping phase durations.

**Decision:** keep the serving baseline and release defaults. Test
[two in-flight frozen-file syncs](NEXT.md) against both serial
ordering controls without changing publication or durability.
Don't prioritize speeding up the clone syscall itself on this fixture.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay on Darwin/arm64 and APFS with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
