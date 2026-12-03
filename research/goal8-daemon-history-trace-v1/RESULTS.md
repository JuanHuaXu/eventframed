# Historical-read tails contain two distinct lock waits

Eight 24-second daemon waves ran against the same write-heavy
Flat tenant with 960 prefilled records, 40 Capture/s, 100 live
Recall/s and 12 fixed-cutoff reads/s. Trace was restricted to
the historical lane in four waves. All 7,680 Captures and
19,200 live Recalls returned within 100 ms. Capture replay,
returned durable journal IDs, cutoff checks and 384 exact
native oracle comparisons passed. All maintenance requests
observed runtime version 1,702.

| Seed | Checkpoint | Historical p99, trace off / on (ms) | Historical misses, off / on (of 288) |
| --- | --- | ---: | ---: |
| 208593690 | No | 42.03 / 43.09 | 71 / 77 |
| 208593690 | Yes | 42.84 / 44.53 | 70 / 82 |
| 1469792172 | No | 44.19 / 48.50 | 72 / 73 |
| 1469792172 | Yes | 44.00 / 40.23 | 70 / 80 |

Every trace pair failed the frozen non-perturbation screen,
including one where p99 improved but misses increased.
The following phase observations are conditional on the
traced runs and are not untraced latency estimates.

| Seed | Checkpoint | Median age (ms) | Event fence | Native search calls | Receipt fence | SQLite commit | Two fences combined |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | No | 41.23 | 8.94 | 4.95 | 7.73 | 0.56 | 18.94 |
| 208593690 | Yes | 40.80 | 9.07 | 6.61 | 7.16 | 0.52 | 18.50 |
| 1469792172 | No | 45.67 | 9.91 | 7.94 | 8.83 | 0.61 | 18.64 |
| 1469792172 | Yes | 38.84 | 9.87 | 4.51 | 8.15 | 0.51 | 19.02 |

These are phase medians over the 12 slowest historical offers
per traced wave. The combined column is computed per offer
before taking the median, not by adding the separate medians.
The event and receipt waits together exceeded native search
call time on 47 of those 48 offers. The measurement does not
identify which writer held either lock, and native calls can
include dependency waits. Do not read these spans as removable
latency or assume that removing one wait leaves the other fixed.

Every traced wave had 92 reads with two native calls, 143 with
three, and 53 with four, with one Store search per read. The
expansion work is real, but it also occurs on timely reads.
An eligibility-first scan remains a candidate optimization,
not evidence that search alone can recover the 20 ms target.
The commit interval was smaller than either observed lock
wait in each tail median; this gives no reason to weaken
durability. See [next steps](NEXT.md). No baseline change.

The archived score reproduces with
`node score.mjs | diff -u summary.json -`. Five scorer guards
pass with `node --test score.test.mjs`. Replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
