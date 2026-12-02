# Goal 8: Memoized view verification

Compared the published warm control and the same policy with an
open-image verification memo. Ordinary ABBA and a race-instrumented pair
were run twice. The second run forwarded cache counters.

| Run | Build / arm | Capture <100 ms (ACKed) / 96 | Exact Recall <100 ms / 400 | Exit to ready / total unready (ms) | Seal + compact publish (ms) |
| --- | --- | ---: | ---: | ---: | ---: |
| Pilot | Ordinary warm | 96 (96) | 399 | 35.3 / 54.6 | 56.2 |
| Pilot | Ordinary memo | 96 (96) | 399 | 26.6 / 39.7 | 11.8 |
| Pilot | Ordinary memo | 96 (96) | 399 | 39.5 / 57.5 | 13.7 |
| Pilot | Ordinary warm | 96 (96) | 400 | 28.8 / 43.3 | 62.8 |
| Pilot | Race warm | 51 (60) | 396 | 53.4 / 77.6 | 315.3 |
| Pilot | Race memo | 69 (74) | 396 | 52.8 / 77.3 | 93.8 |
| Repeat | Ordinary warm | 96 (96) | 400 | 32.1 / 46.6 | 66.4 |
| Repeat | Ordinary memo | 96 (96) | 400 | 29.2 / 57.6 | 12.8 |
| Repeat | Ordinary memo | 96 (96) | 400 | 29.8 / 43.7 | 12.3 |
| Repeat | Ordinary warm | 96 (96) | 398 | 31.9 / 59.3 | 64.5 |
| Repeat | Race warm | 49 (61) | 397 | 54.3 / 68.1 | 315.9 |
| Repeat | Race memo | 72 (74) | 396 | 52.3 / 76.9 | 86.7 |

Repeat candidate counters were 19,323 hits / 315 full checks in each
ordinary arm and 11,809 / 237 in the race arm (about 98% hits).
Race-instrumented placements increased from 58 to 72 in both pairs.
All arms performed the warm handoff, stayed at eight catch-up images,
and passed receipt replay, retire, and exact Recall assertions.
The memo guard, warm-handoff guard, receipt rollback guard and placement
drain/crash checks passed, with no race reports. The separate eight-
and sixteen-row compaction crash matrices were not rerun on this variant.

**Decision: retain as feedstock; no baseline promotion.** Both race
comparisons improved Capture but missed 96/96. Every ordinary arm passed;
there is no ordinary pass-rate gain in this sample. Exit-to-ready was
similar in the race pairs, but total unready rose in the repeat; restart
non-inferiority is unproven. Race builds are a diagnostic stressor, not
production latency. The observed publication improvement was not offset
by fewer placements. Reclaim still includes destination and source checks,
native delete, and a marker transaction under the owner lock; measuring
their separate costs is the next lead. Do not carry memoization over to
reclaim without a separate recovery argument.

The compressed traces include complete synthetic results. Use
`score.mjs` on decompressed `ordinary.txt` and `race.txt`;
set `EF_MEMO_NO_COUNTERS=1` only for the pilot.
