# Verified timestamp reuse and four workers clear the tested restart target

**Retain as the leading startup component, not the joint lab or
shipping baseline.** Four workers with timestamp reuse reached
first ACK below 100 ms in both race blocks. Both reuse arms passed
both ordinary screens, but each failed one paired race screen on
timely live Recall. No absolute race serving pass was observed.

| Build / startup arm | Archive verify (ms) | Availability pass (ms) | First ACK (ms) | Timely live / 100 | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- | --- |
| Ordinary two / reparse | 9.02, 8.40 | 0.61, 0.60 | 38.44, 36.81 | 100, 100 | 34.16, 39.28 | 237, 239 |
| Ordinary two / reuse | 9.71, 8.40 | <0.01, <0.01 | 37.82, 35.21 | 100, 100 | 23.38, 33.70 | 248, 249 |
| Ordinary four / reuse | 6.37, 7.51 | <0.01, <0.01 | 33.42, 34.44 | 100, 100 | 31.67, 36.21 | 245, 248 |
| Race two / reparse | 34.26, 35.54 | 13.87, 14.21 | 116.49, 121.66 | 88, 85 | 82.14, 85.88 | 157, 152 |
| Race two / reuse | 35.33, 35.63 | <0.01, <0.01 | 104.41, 104.17 | 81, 88 | 76.84, 86.53 | 157, 155 |
| Race four / reuse | 26.19, 26.09 | <0.01, <0.01 | 95.23, 95.45 | 83, 88 | 81.64, 83.25 | 151, 158 |

Both values in each row are paired block order. All blocks met
160/160 Capture and 300/300 historical Recall deadlines. Packet
p99 excludes refusals and conflicts; the timely counts include
all original offers. Timely audits finish within 25 ms of enqueue.
No queue refusals occurred in any race block. Four-worker race
misses were 16 and 12 live snapshot conflicts plus one late packet
in the first block. First ACK was 95.23 and 95.45 ms, with
readiness at 83.80 and 83.62 ms.

Holding two workers fixed removed the separate 13.87--14.21 ms
race reparse pass. Moving to four workers with reuse reduced the
archive verification stage by another 9.14 and 9.54 ms relative
to two workers with reuse. All workers joined before readiness;
the paired experiments do not show that the startup changes
caused the later variation in live conflicts.

The reparse and reuse paths performed the same exact durable
receipt verification. The candidate retained only the timestamps
returned by those checks and refused a missing witness. Directed
tests caught corrupt sealed receipts, recovered an acknowledged
native record with a still-pending intent, discarded a pending
intent without native bytes, and checked exact cutoff equality.
Matched runs preserved the 104-receipt crash frontier, persisted
Recall journals and replayed every acknowledged record. Both Go
suites passed with no race reports. No production or socket test.

Next hold this startup component fixed in a controlled diagnostic
of live snapshot conflicts. Do not call the joint gate met until
the live, audit and restart targets pass together across mixes.

Replay with `bash research/goal8-archive-start-reuse-v1/run.sh OUT`.
Rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, scratch build cache
and module downloads disabled.
