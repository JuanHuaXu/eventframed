# Receipt flushes do not explain every slow write

The instrumented ordinary replay served all absolute deadlines in all
16 waves. Both backup arms restored all 24 offered corpus/receipt pairs
on time. Rotation without backup is an attribution control, not a backup
candidate.

| Ordinary profile | Single sidecar, no backup Recall p99 | Timed sidecar | Rotation only | Rotation with backup |
| --- | ---: | ---: | ---: | ---: |
| Steady 256019 | 13.29 ms | 12.36 ms | 11.54 ms | 13.49 ms |
| Steady 852089 | 13.05 ms | 13.45 ms | 13.83 ms | 13.39 ms |
| Clustered 256019 | 44.49 ms | 42.40 ms | 43.94 ms | 51.39 ms |
| Clustered 852089 | 61.65 ms | 43.62 ms | 43.34 ms | 45.85 ms |

Adding backup to the same rotation schedule increased Recall p99 in
three of four matches. Both without and with backup, the generation arm
missed both steady relative gates (Capture in the first rotation-only
profile, Recall in the second; Capture in both backup profiles).
The generation backup arm passed 1/4 joint profiles, and the timed
sidecar passed 2/4. Neither is a baseline promotion. Generation
successor waits were observed four times with rotation alone and twice
with backup across 2,400 Recalls in each arm.

The ordinary traces account for 9,600 receipt writes and 38,400 scoped
fsync calls; no F_FULLFSYNC calls were observed. Across the generation
backup profiles, receipt Exec p95 was 1.11--1.24 ms and the p95 of
summed scoped flush time was 0.31--0.33 ms. These are separate
percentiles, not a decomposition of a percentile. No ordinary receipt
write exceeded the predeclared 10 ms spike threshold, so the earlier
15--22 ms steady spikes remain unassigned.

On steady seed 256019 with rotation and backup, the longest measured
receipt Exec was 8.55 ms, of which 5.59 ms was in instrumented flush
calls. The next longest was 6.98 ms with only 0.19 ms in those calls.
On clustered seed 256019 in the same arm, the longest Exec was 4.00 ms
with 0.24 ms in the calls. The unexplained remainder can include SQL
step/setup, other I/O or scheduler delay; the probe cannot distinguish
these. Without a no-probe arm, timing perturbation from instrumenting
is not estimated. The compared order was rotated by arrival profile
and reversed on the second seed; the samples are not confidence intervals.

Directed ordinary and race controls passed, including the successor
pause followed by a traced receipt write, the process cuts and exact
paired restore. The clustered race replay found no race; both backup arms
restored 6/6 pairs. With generation backup, 143/240 Capture and 501/600
Recall offers missed their deadlines; the no-backup control missed
143/240 and 489/600. These timings are not release evidence.
The scorer rejected three injected trace faults: zero calls, flush
time beyond the enclosing Exec, and a negative flush duration.

**Decision:** Keep the scoped probe and rotation-only comparison as
diagnostics, not a change to the serving reference. Do not remove
durability work or retune the explicit successor wait on this evidence.
Measure commit-adjacent non-flush phases and corpus-lock holders before
selecting a timing rescue. Production and shipping defaults were untouched.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/arm64 on APFS using `sh run.sh EXISTING_EMPTY_OUTPUT_DIR REPO`.
The first preparation attempt stopped before compilation on a generated
import declaration. The corrected replay used the same predeclared seeds,
arms, deadlines and workload; there was no omitted measured wave.
