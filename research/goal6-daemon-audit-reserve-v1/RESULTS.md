# One reserved slot improves audit freshness without extra starts

Eight counterbalanced waves used the eligibility-first Flat
candidate on the shared write-heavy tenant. Each offered
40 Capture/s, 100 live Recall/s, 12 fixed-cutoff reads/s and
40 rotations. FIFO had eight slots; the candidate used seven
ordinary slots and one protected earlier-cutoff slot. Both
used the same worker start rule and cutoff witness.

| Seed | Prefill | Arm | Starts | Timely ordinary / nominations | Timely earlier / nominations | Capture p99 ms | Recall p99 ms | History p99 ms | History misses |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | 320 | FIFO | 480 | 2 / 2402 | 63 / 287 | 24.22 | 37.90 | 39.42 | 75 |
| 208593690 | 320 | Reserve | 480 | 2 / 2402 | 96 / 287 | 23.98 | 39.79 | 40.28 | 69 |
| 208593690 | 960 | FIFO | 479 | 1 / 2401 | 63 / 288 | 25.75 | 39.93 | 40.64 | 77 |
| 208593690 | 960 | Reserve | 480 | 2 / 2403 | 96 / 286 | 23.53 | 37.19 | 38.91 | 70 |
| 1469792172 | 960 | Reserve | 480 | 4 / 2404 | 95 / 285 | 25.79 | 39.33 | 41.01 | 71 |
| 1469792172 | 960 | FIFO | 480 | 3 / 2403 | 67 / 286 | 23.52 | 36.72 | 36.39 | 70 |
| 1469792172 | 320 | Reserve | 480 | 4 / 2404 | 95 / 285 | 24.79 | 40.93 | 39.52 | 70 |
| 1469792172 | 320 | FIFO | 481 | 1 / 2401 | 66 / 288 | 23.20 | 38.12 | 36.58 | 67 |

Each policy used 1,920 total starts across its four waves.
The reserve raised timely completions from 266 to 394, a
48.1% increase, and reduced stale verdicts from 1,654 to
1,526. Earlier-cohort completions rose by 28--33 per pair.
Ordinary completion counts never fell, so better totals
did not conceal a loss under the frozen ordinary guard.
Nevertheless, only two to four ordinary jobs finished within
one second per reserve wave. Just 394 of 10,756 total reserve
nominations finished on time. This improves allocation of a
fixed number of starts in this replay; it does not establish
equal compute effort or useful outcomes.

All 7,680 Captures and 19,200 live Recalls met 100 ms.
All acknowledged Capture receipts replayed exactly, returned
journal IDs reopened, and all 384 native oracle checks matched.
Both sizes passed the paired joint screen in forward order and
failed it in reverse order, where all three foreground p99
values regressed by more than 5% and historical misses rose.
Every wave still missed 20 ms historical deadlines. Larger
reserve restarts were 114.15--114.60 ms with no checkpoint.

**Decision:** retain the bounded reserve as an audit-freshness
component only. Do not change the serving comparator or promote
to production. The tested policy classifies earlier cutoffs
from prior nominations within one lab tenant, not predicted
utility, author identity, or data truth. Move to independently
varied arrivals and a trustworthy cutoff classification before
expanding the worker policy. See [next steps](NEXT.md).

The first setup attempt stopped before collecting any waves
because the inherited wake helper had not yet been copied.
The overlay now edits that helper in its isolated staged copy.
The reserved-lane and cutoff controls passed under race
instrumentation, and the scorer's five negative tests passed.
Re-score with `node score.mjs | diff -u summary.json -` and
replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
