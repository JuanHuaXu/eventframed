# Goal 8: Recall tail is in nomination on the traced fixture

Joined all 6,400 offers to server spans across eight arms. No
serving policy changed. All ordinary runs met both gates; resumed
ordinary Recall p99 was 16.7--19.5 ms. This traced comparison did
not pair trace-on and trace-off arms, so it does not establish
observer neutrality.

| Race arm | Timely resumed Capture / 160 | Timely valid resumed Recall / 400 | Resumed Recall p99 | Resumed offers at or above 80 ms |
| --- | ---: | ---: | ---: | ---: |
| Control 1 | 78 | 391 | 115.4 ms | 24 |
| Live eight 1 | 91 | 400 | 85.9 ms | 17 |
| Live eight 2 | 94 | 400 | 88.1 ms | 14 |
| Control 2 | 82 | 399 | 84.4 ms | 12 |

All 67 resumed race offers at or above 80 ms had nomination as
their largest measured phase. No first-wave offer entered this
cohort. There were 40 live and 27 historical offers; each had one
service attempt and no retry backoff. All ten late responses were
valid HTTP 200 responses and occurred in controls; this replay does
not reproduce the previous candidate-only deadline cluster.

| Measured span, median (ms) | All 67 | Live 40 | Historical 27 |
| --- | ---: | ---: | ---: |
| Base and immutable-image search | 58.90 | 55.10 | 65.87 |
| Append search | 1.94 | 1.96 | 1.94 |
| Native decode (nested in search) | 57.71 | 54.42 | 62.82 |
| Native backend call (nested in search) | 2.07 | 1.95 | 3.24 |
| Durable journal | 4.69 | 4.88 | 4.27 |

The sum of router-entry and router-exit mutex waits was at most
0.002 ms in the resumed tail. SQLite and audit spans still varied.
The medians are separate cohort summaries, not additive terms
for a single request. Decode is elapsed time inside the decoding
span; scheduling while descheduled can be charged there. No CPU
profile proves decoding caused the deadline misses.

Both Go suites, including the crash and startup guards, passed.
Every acknowledged Capture retired and replayed, and every accepted
audit completed. Both live-eight candidates again improved timely
Capture without meeting the 160/160 race target.

**Decision: no baseline change.** Prioritize a verified per-image
availability bound that can skip wholly future immutable images
before search and decode. Test mixed cutoffs, exact boundary equality,
ties, immutable image replacement, and fail-closed handling of
unknown metadata. This primarily helps historical Recall. Treat
later hydration of globally ranked live candidates as a separate
hypothesis; it must preserve cutoff eligibility and ranking exactly.
