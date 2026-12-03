# The cutoff witness rescues completed audits, not queue freshness

The real daemon's two counterbalanced, untraced mixed-load pairs
used the same 50 ms diagnostic ticker, 128-slot FIFO and no backups.
All four 24-second waves served the 40 Capture/s, 100 Recall/s,
12 historical reads/s and 40-rotation schedule. During load,
post-cutoff ingest in a separate tenant advanced the global
snapshot without changing the fixed historical input.

| Run | Gate | Completed / within 1 s | Stale | Dropped | End backlog | Completion age p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Exact global | 1 / 1 | 236 | 2,324 | 128 | 0.031 s |
| 208593690 | Fixed cutoff | 295 / 25 | 0 | 2,266 | 128 | 14.859 s |
| 1469792172 | Exact global | 1 / 1 | 318 | 2,242 | 128 | 0.001 s |
| 1469792172 | Fixed cutoff | 243 / 14 | 0 | 2,318 | 128 | 16.979 s |

Each wave had 2,689 nominations, including the pre-wave Recall.
No worker errors or deduplication occurred. All cutoff-witness
dispatches completed, but only 25/2,689 (0.93%) and 14/2,689
(0.52%) of all nominations completed within one second. Keeping
older jobs is defensible for retrospective analysis; it is not a
freshness success. The worker only evaluates a read-only proposal:
completion does not establish useful learning or a causal effect.

| Run | Gate | Capture p99 (ms) | Recall p99 (ms) | Historical read p99 (ms) | Deadline misses C / R / H | Restart to fresh Capture (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Exact global | 78.38 | 115.94 | 126.33 | 0 / 153 / 160 | 134.57 |
| 208593690 | Fixed cutoff | 77.87 | 120.75 | 121.50 | 0 / 131 / 162 | 139.16 |
| 1469792172 | Exact global | 76.23 | 114.39 | 110.79 | 0 / 141 / 155 | 126.40 |
| 1469792172 | Fixed cutoff | 74.95 | 120.35 | 120.66 | 0 / 157 / 166 | 127.00 |

All 3,840 Captures replayed exactly and all 2,690 historical
journals per wave reopened. Cutoff exclusion held. In the first
pair, the candidate missed the relative historical-read guard by
two extra late reads despite an improved p99. In the second it
missed both the Recall and historical-read guards. Both candidates
missed the unchanged absolute serving/restart screen. This is an
isolated synthetic Unix-socket test, not live OpenClaw or a provider
benchmark. No released implementation or production setting changed.

Under the race detector, 24 directed cases covered both stores.
Future-only inserts preserved the entire original response before
work and at a forced cut after hydration; exact global validation
rejected that same motion. At-cutoff and earlier inserts and deletion
failed closed on both sides of hydration. An older anchor and a
same-version evidence mismatch were also rejected. Two initial
setups failed before timed work: the runner needed to format the
overlaid journal package before compiling controls, and the memory
test fixture needed the explicit model ID for its stored vector.
Neither setup contributed measurements.

**Decision:** keep cutoff validity as a component, not a serving or
freshness baseline. Compare bounded idle wake-up and deadline-aware
fair admission next without relaxing evidence rules. Measure
candidate/state latency separately. See [next steps](NEXT.md).

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay on the pinned Darwin/arm64
fixture with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
