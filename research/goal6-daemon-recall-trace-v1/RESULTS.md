# More worker ticks did not make background work fresh under load

Eight 24-second no-backup waves crossed the configured 30-second worker
cadence and a 50 ms diagnostic cadence with tracing off/on. Two repetitions
used the same synthetic schedule in opposite arm order: 40 Capture/s,
100 Recall/s, 12 historical audit reads/s and 40 rotations per wave.
All 7,680 Captures met 100 ms and replayed exactly. All waves missed
deadlines for ordinary Recall (100 ms) and historical audit reads (20 ms).
Successful reads and on-time reads are distinct.

| Run | Policy | Capture p99 (ms) | Recall p99 (ms) | Audit p99 (ms) | Recall / audit misses | Worker ticks / busy skips | Dispatched / stale / completed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | 30 s | 78.83 | 114.68 | 116.97 | 124 / 157 | 0 / 0 | 0 / 0 / 0 |
| 208593690 | 30 s, traced | 77.74 | 112.27 | 116.29 | 120 / 156 | 0 / 0 | 0 / 0 / 0 |
| 208593690 | 50 ms | 75.33 | 115.01 | 108.70 | 130 / 148 | 483 / 201 | 279 / 278 / 1 |
| 208593690 | 50 ms, traced | 76.52 | 114.54 | 108.48 | 129 / 166 | 483 / 277 | 203 / 202 / 1 |
| 1469792172 | 30 s | 83.08 | 115.19 | 111.33 | 135 / 175 | 0 / 0 | 0 / 0 / 0 |
| 1469792172 | 30 s, traced | 77.78 | 113.08 | 115.67 | 131 / 165 | 0 / 0 | 0 / 0 / 0 |
| 1469792172 | 50 ms | 78.42 | 116.74 | 122.42 | 144 / 161 | 483 / 217 | 263 / 262 / 1 |
| 1469792172 | 50 ms, traced | 76.91 | 114.37 | 128.70 | 130 / 157 | 483 / 164 | 316 / 315 / 1 |

At 50 ms, each wave accepted 331-444 jobs, dropped 2,245-2,358
nominations, and ended the load window with 128 jobs still queued.
Dispatch age p95 was 13.65-16.98 s. The single completed job per wave
took 1.63-49.97 ms from acceptance. After the separate idle drain
with one new stable historical Recall, each queue was empty; each
reported two additional completions and 127 additional stale verdicts,
not 129 useful completions. The default cadence produced no worker tick
inside the observation window. The historical audit reads are foreground
requests, not measurements of this worker.

In the two configured-cadence traced waves, the medians among each
wave's 24 slowest ordinary Recalls were 22.78-23.26 ms for search,
56.88-58.67 ms for candidate and state work, and 31.89-32.15 ms for
durable receipts. Within receipts, journal writer-fence wait was
29.08-29.81 ms versus 0.31-0.32 ms for commit and 0.10-0.12 ms for
sync (nested in commit). Client time outside the handler was 0.10-0.13 ms.
These are conditional phase medians, not additive estimates or causal
effects. The configured-cadence traces passed the paired perturbation
screen; both fast-cadence traces failed it. Use their queue outcomes as
diagnostics, not non-intrusive serving estimates.

**Decision:** no serving or worker-policy promotion. Faster polling exposes
staleness rather than resolving it. Next, isolate candidate/state work
and test whether scoped, as-of snapshot validation retains the stale-job
guards while allowing disjoint writes. Keep queue drops and stale jobs
in the freshness accounting. See the [protocol](PROTOCOL.md) for the
isolated socket replay; no live OpenClaw, provider, or production changes.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`.
