# Checkpointing rescues loaded Flat restart, not joint serving

Four 24-second waves queried the Flat tenant receiving 40 Captures/s.
Both paired comparisons observed the same store snapshot at runtime
version 1,702. Publication was charged to the same window as serving.
The old daemon was reaped before each new daemon opened its store.

| Seed | Arm | Request ms | Native open ms | Durable restart ms | Capture p99 ms | Recall p99 ms | History p99 ms | Misses C / R / H | Worker within 1 s |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| 208593690 | Observe | 2.19 | 58.71 | 112.80 | 31.10 | 40.40 | 42.50 | 0 / 0 / 73 | 63 |
| 208593690 | Publish | 40.12 | 14.50 | 68.92 | 31.65 | 40.55 | 42.84 | 0 / 0 / 74 | 69 |
| 1469792172 | Publish | 19.19 | 14.79 | 69.69 | 32.03 | 44.43 | 44.51 | 0 / 0 / 76 | 62 |
| 1469792172 | Observe | 2.13 | 62.17 | 117.70 | 29.63 | 39.96 | 40.80 | 0 / 0 / 79 | 64 |

Both publications and both checkpointed restarts met 100 ms.
Neither observe-only restart did. Native open fell by 44-47 ms,
while whole restart fell by 44-48 ms. All 3,840 Capture receipts
replayed exactly; all 192 native oracle checks matched. The
cutoff backfill and retirement controls passed before declaring
the waves valid, as did the separate interrupted-checkpoint
control. This is process-death recovery, not power-loss testing.

Neither pair passed the full serving guard. The forward pair
had one additional historical miss with publication. In reverse
order, all three foreground p99 values exceeded the 5% guard
even though historical misses fell from 79 to 76. Among the six
historical reads offered within 250 ms either side of publication,
three missed in each publish arm versus two and zero against
observe. This is a timing diagnostic, not proof that publication
caused every nearby miss. All Capture and Recall offers met
100 ms in all waves. Timely worker counts retained at least
95% in both pairs, but only 62-69 of 2,689 checkpoint-arm
nominations finished within one second.

**Decision:** keep scheduled checkpointing as a restart rescue
and retain the no-publication Flat arm as the mixed-load
comparator. No default or release baseline changes. A policy
that publishes away from active demand is a separate untested
rescue; do not treat low-pressure or idle maintenance as free
without a defined publication age and dirty-tail bound.

The first attempt ran the first pair and then panicked because
the inherited arm reversal indexed a four-arm list. It was not
scored. After correcting the reversal, both pairs and Go tests
finished; the legacy wrapper still returned a nonzero status
because it expected eight waves. The study runner now validates
the four-wave run with its own scorer, including Go PASS and
all inherited controls. No offers, deadlines or wave data were
changed in scoring.

Re-score with `node score.mjs | diff -u summary.json -`,
verify the guards with `node --test score.test.mjs`, and replay
with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
