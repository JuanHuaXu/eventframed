# Fixed-cutoff cache avoids searches but does not improve serving tails

Use the repeat, not the [pilot](SETUP.md), for latency decisions. Eight
counterbalanced 24-second waves used 960 prefilled rows, 40 Captures/s,
100 live Recalls/s, 12 historical reads/s, scheduled checkpoint publication,
rotations, and the same earlier-cutoff audit reserve. All arms used the same
query mix: half repeated, half with distinct suffixes.

| Seed | Clock | Historical p99 ms, off / on | Historical misses of 288, off / on | Capture / live Recall misses, off -> on | One-second audits, off / on | Restart ms, off / on |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| 672804213 | Aligned | 40.98 / 326.23 | 74 / 76 | 0 / 0 -> 10 / 30 | 99 / 98 | 74.75 / 74.81 |
| 672804213 | Shifted | 29.87 / 132.60 | 14 / 22 | 3 / 9 -> 8 / 20 | 116 / 110 | 74.58 / 76.09 |
| 91815542 | Shifted | 27.97 / 28.00 | 12 / 11 | 0 / 8 -> 0 / 10 | 113 / 111 | 70.82 / 69.18 |
| 91815542 | Aligned | 111.49 / 191.59 | 90 / 93 | 12 / 38 -> 12 / 32 | 96 / 98 | 69.95 / 68.05 |

The cache hit on 531 of 1,152 historical offers (46.1%), with 132--133
hits per candidate wave and 31 retained entries at observation. Encoded
search payloads occupied about 1.56 MB at observation, excluding Go object
overhead, keys and graph copies. Avoiding these searches did not clear the
relative historical or joint guard in any pair. Historical misses rose
from 190 to 202. The worst aligned candidate burst began within 0.5 ms of
its offers and saw three replies around 326 ms; the traces do not identify
which competing action caused the stall. Retain the adverse control rows.

The repeat replayed all 7,680 acknowledged Captures, reopened returned
journals, and matched all 384 native oracle checks. The cache also matched
96 ordered historical oracle probes before and after restart across its
four waves, including exercised hits. Directed cutoff backfill, retirement,
and interrupted checkpoint controls passed. No race-build performance or
power-loss claim is made for the new candidate.

**Independent correctness blocker:** [cutoff-valid reuse is not
decision-state parity](BOUNDARY.md). A deterministic Go test held the
nomination fixed and changed 30/64 audit choices simply by refreshing the
evidence epoch after a future-only Capture. The measured worker counts
therefore include a potential change in audit selection. Do not infer an
audit capacity effect from a comparison of those counts alone.

**Decision:** keep the serving comparator. Retain exact nomination reuse
and invalidation as a component result; retire reuse of the old decision
snapshot. Follow [the fresh-decision reference](NEXT.md) before profiling
a narrower read optimization. No production or release-default changes.

Re-score with `node score.mjs | diff -u summary.json -`. Check the scorer
with `node --test schedule.test.mjs`. Replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`; run the epoch test separately to
avoid overlapping timed waves with a Go compile.
