# Fresh decision binding fixes the epoch bug, not the serving tail

Eight counterbalanced 24-second waves used fresh schedule seeds from the
same synthetic generator. Both arms used 960 prefilled rows, 40 Captures/s,
100 live Recalls/s, 12 historical reads/s, scheduled checkpoint publication,
and background audits with earlier-cutoff reservation. Half the historical
queries repeated and half used distinct suffixes. The control was no cache.

| Seed | Clock | Historical p99 ms, off / on | Historical misses of 288, off / on | Capture / live Recall misses, off -> on | One-second audits, off / on | Restart ms, off / on |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| 84726019 | Aligned | 57.83 / 224.00 | 82 / 79 | 0 / 0 -> 6 / 18 | 99 / 98 | 76.42 / 75.02 |
| 84726019 | Shifted | 30.50 / 53.74 | 23 / 21 | 0 / 0 -> 0 / 0 | 115 / 116 | 75.12 / 75.63 |
| 90368130 | Shifted | 109.08 / 24.46 | 17 / 14 | 8 / 21 -> 0 / 0 | 113 / 116 | 72.57 / 68.62 |
| 90368130 | Aligned | 48.02 / 47.53 | 75 / 78 | 0 / 0 -> 0 / 0 | 99 / 99 | 72.02 / 80.07 |

The cache avoided 529 native searches across 1,152 historical offers (45.9%).
Historical misses fell from 197 to 192 in total, and one-second audit
completions rose from 426 to 429. One shifted pair passed the relative
joint guard. The other shifted pair and both aligned pairs failed it.
Every restart met 100 ms, but one aligned pair missed the relative restart
guard, and no candidate wave met the absolute historical deadline. Keep the
adverse no-cache shifted row; its misses are part of the evidence. The
untraced waves cannot attribute tail spikes to one lock or component.

All 7,680 acknowledged Captures replayed, returned receipts reopened, and
all 384 native oracle checks matched. In the four enabled waves, the 96
extra ordered historical oracle comparisons matched both native results and
the current graph/snapshot pair. Four post-reopen controls proved a real
cache hit with the same nomination and a newly committed evidence epoch.
Cutoff-visible backfill, retirement, and interrupted checkpoint controls
passed. These are [directional correctness checks](BOUNDARY.md), not
arbitrary full-packet, race-build, or power-loss qualification.

**Decision:** retain fresh decision binding as the correctness reference;
do not promote exact-query caching. Keep the lab comparator and shipping
defaults unchanged. The [next experiment](NEXT.md) should share an exact
eligible index/payload generation across novel queries and distinguish the
search fence from the durable receipt fence.

Re-score with `node score.mjs | diff -u summary.json -`. Replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
