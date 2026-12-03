# Eligibility-first Flat improves foreground service but misses the joint guard

Eight counterbalanced daemon waves used the 24-second
40 Capture/s, 100 live Recall/s, 12 history/s schedule on the
write-heavy tenant. No checkpoint was published. All 7,680
Captures and 19,200 ordinary Recalls met their 100 ms limits.
All Capture receipts replayed exactly, all returned query journals
reopened, and all 384 native top-20 checks matched the fixture
oracle. The candidate's separate fractional cutoff, retirement
and all-future search controls passed.

| Seed | Prefill | Arm | Capture p99 ms | Recall p99 ms | History p99 ms | History misses / 288 | One-second audits / 2689 | Restart ms |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | 320 | Expand | 32.24 | 42.84 | 47.98 | 82 | 65 | 86.73 |
| 208593690 | 320 | Prefilter | 25.12 | 39.61 | 41.19 | 68 | 112 | 89.69 |
| 208593690 | 960 | Expand | 28.97 | 40.40 | 41.53 | 72 | 80 | 111.94 |
| 208593690 | 960 | Prefilter | 24.90 | 37.54 | 39.13 | 70 | 74 | 112.01 |
| 1469792172 | 960 | Prefilter | 21.96 | 37.43 | 37.81 | 68 | 68 | 110.87 |
| 1469792172 | 960 | Expand | 30.17 | 43.27 | 45.06 | 74 | 67 | 112.02 |
| 1469792172 | 320 | Prefilter | 22.83 | 38.17 | 38.42 | 74 | 68 | 89.07 |
| 1469792172 | 320 | Expand | 32.78 | 43.23 | 47.78 | 82 | 81 | 86.66 |

The candidate filtered 288 requests per wave before the oracle
without any fallback. One cold view build took 5.80--6.28 ms
at 320 prefill and 15.26--17.54 ms at 960. Maintaining the
view for 960--961 committed rows, including a possible after-wave
write, took 3.01--3.67 ms cumulatively per wave. These are
operation wall times, not deducted from the serving measurements.

Historical p99 improved 5.8--19.6% in every pair. Historical
misses fell from 310 to 280 overall, and fell in each pair, but
every wave still missed 20 ms. All four foreground relative
guards passed. The worker retained less than 95% of the
matched timely completions in two pairs (74/80 and 68/81),
despite more timely completions when pooling all four pairs
(322 vs 293). No size passed both paired joint screens.
Neither larger candidate wave met the 100 ms restart limit.
These repeat measurements are controlled synthetic results,
not generalization to independent query families or production.

**Decision:** keep the prefilter as a tested foreground
optimization, not a lab-baseline replacement or release
default. Carry the worker regression cases forward and treat
checkpointing, lock waits, and audit freshness as separate
problems. See [next steps](NEXT.md) and the [rejected setup](SETUP.md).

Re-score with `node score.mjs | diff -u summary.json -`, test
the scorer with `node --test score.test.mjs`, and replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
