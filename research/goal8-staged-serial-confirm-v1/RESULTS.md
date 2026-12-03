# Fresh-seed serving confirms staged serial; restart timing remains open

These fixed-schedule ordinary waves used the two untouched seeds
in [the protocol](PROTOCOL.md), with the seal-phase tracer and
its file timers disabled. Each 24-second wave offered 40 Capture/s,
100 Recall/s and 12 audits/s, with 40 rotations. All six waves
met every absolute deadline. All 96 backup offers sealed on time
and later restored the exact corpus and receipt cut.

| Seed | Policy | Capture p99 | Recall p99 | Audit p99 | Post-callback seal p95 | Verified restores |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 3934265699 | No backup | 48.87 ms | 51.75 ms | 8.85 ms | N/A | N/A |
| 3934265699 | Interleaved backup | 54.55 ms | 60.24 ms | 11.29 ms | 106.90 ms | 24/24 |
| 3934265699 | Staged serial backup | 49.18 ms | 50.38 ms | 10.04 ms | 67.27 ms | 24/24 |
| 2552473779 | No backup | 43.39 ms | 44.29 ms | 16.22 ms | N/A | N/A |
| 2552473779 | Interleaved backup | 44.57 ms | 49.89 ms | 10.67 ms | 115.66 ms | 24/24 |
| 2552473779 | Staged serial backup | 43.84 ms | 44.53 ms | 16.06 ms | 68.85 ms | 24/24 |

Staged serial cleared the absolute and both relative Capture/Recall
guards in both seeds. It cut post-callback seal p95 by 37-40% and
Recall p99 by 11-16% versus interleaving. Its Recall p99 was
1.37 ms below and 0.24 ms above the matched no-backup waves.
The result is specific to synthetic in-process Store service,
fixed compaction, and the tested host and workload.

## Reaped process exit to first fresh Capture

| Seed | Cut | Interleaved ACK | Staged serial ACK | 5% guard |
| --- | --- | ---: | ---: | --- |
| 3934265699 | Unsealed | 37.53 ms | 28.10 ms | Pass |
| 3934265699 | Sealed | 29.68 ms | 27.71 ms | Pass |
| 2552473779 | Unsealed | 27.83 ms | 27.90 ms | Pass |
| 2552473779 | Sealed | 26.72 ms | 28.72 ms | Fail (+7.5%) |

All eight reaped ordinary cases recovered the expected live
prefix, produced a fresh durable ACK below 100 ms, and preserved
the sealed/unsealed distinction. The staged candidate met the
5% guard in three of four pairs. The missed guard was about
2.00 ms; this is insufficient to establish restart non-inferiority
and does not establish a systematic slowdown. This is Store Open
plus a fresh Capture after the child was reaped, not full
OpenClaw start time or host power-loss recovery.

Both backup arms in the six-second race replay restored 6/6 pairs
and reported no data race. No backup, interleaved backup, and
staged serial missed 426, 423, and 428 Recall deadlines,
respectively. The race-build timed restart cases all recovered the
correct cut but took 193-207 ms to first ACK. These instrumented
values are diagnostic, not release timing. Two setup checks failed
before any workload ran; neither produced a confirmation sample.

**Decision:** retain staged serial as the preferred candidate
for fixed-schedule synthetic serving. Do not promote the combined
serving/restart baseline or production default. Keep the speed
guard intact and investigate restart variability with a separate
paired cold/warm study before any wider configured service trial.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. The scorer rejects a lost receipt,
an accepted unsealed archive, and a retimed demand row. Replay
on Darwin/arm64 and APFS with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
