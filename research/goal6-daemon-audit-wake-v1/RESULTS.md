# A short queue makes audits timely; idle wakes recover unused capacity

All six counter-ordered waves used the same cutoff witness, one worker,
50 ms diagnostic ticker, no backup, and 24 seconds at 40 Capture/s,
100 Recall/s and 12 historical reads/s. Each wave had 2,689 nominations,
including the pre-wave Recall. Refused nominations stay in the
denominator.

| Run | Queue | Completed / within 1 s | Dropped | Ending depth | Wake starts | Completion age p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 208593690 | 128, tick | 252 / 25 | 2,309 | 128 | 0 | 15.940 s |
| 208593690 | 8, tick | 278 / 268 | 2,403 | 8 | 0 | 0.752 s |
| 208593690 | 8, wake | 398 / 390 | 2,283 | 7 | 121 | 0.474 s |
| 1469792172 | 128, tick | 201 / 7 | 2,360 | 128 | 0 | 16.763 s |
| 1469792172 | 8, tick | 308 / 297 | 2,373 | 8 | 0 | 0.800 s |
| 1469792172 | 8, wake | 400 / 392 | 2,281 | 7 | 155 | 0.473 s |

No job was stale, failed or deduplicated. One job was executing at
sampling in each wake wave and did not count as completed. Wake
improved one-second completions by 122 and 95 over eight-slot ticking.
It raised all-nomination timely coverage from 0.93% and 0.26% with
the long queue to 14.50% and 14.58%. The successful-job age percentiles
exclude drops and pending work. This is a queue-freshness gain, not
evidence that more audits improved downstream prediction or learning.

| Run | Queue | Capture p99 (ms) | Recall p99 (ms) | Historical read p99 (ms) | Deadline misses C / R / H | Restart to fresh Capture (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 208593690 | 128, tick | 78.03 | 117.35 | 116.60 | 0 / 147 / 160 | 135.05 |
| 208593690 | 8, tick | 78.54 | 121.31 | 128.30 | 0 / 164 / 149 | 127.98 |
| 208593690 | 8, wake | 77.39 | 113.21 | 114.52 | 0 / 129 / 166 | 124.49 |
| 1469792172 | 128, tick | 77.22 | 116.47 | 122.68 | 0 / 155 / 162 | 123.37 |
| 1469792172 | 8, tick | 77.50 | 118.29 | 119.20 | 0 / 138 / 154 | 122.32 |
| 1469792172 | 8, wake | 77.16 | 113.87 | 105.38 | 0 / 140 / 160 | 131.82 |

All 5,760 Captures replayed exactly. Each wave reopened all 2,690
historical journals with cutoff exclusion. Wake cleared the full
relative screen against the 128-slot queue only in the second
repetition: historical-read misses increased 160 to 166 in the first,
despite improved p99. Wake missed the paired screen against the
eight-slot tick control in both repetitions. None met the absolute
Recall, historical-read and restart screens. These arms varied queue
policy but had no worker-off control, so they do not establish how
much of the existing serving tail came from background execution.

The 24 cutoff parity/rejection cases and the directed tick-budget,
busy, cancellation, FIFO and signaling checks passed under the race
detector. Archived counters accounted for all nominations and kept
starts at or below processed ticks. Foreground wave timing came from
ordinary builds only.

**Decision:** keep eight-slot wake as a freshness comparator, not
the released baseline. Test worker-off against wake and attribute
the foreground stall before granting more background budget.
See [next steps](NEXT.md).

Re-score with `node score.mjs | diff -u summary.json -`; run
`node --test score.test.mjs`. Replay on the pinned Darwin/arm64
fixture with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
