# WAL synchronization dominates measured active Capture holds

Eight counterbalanced waves repeated the writer-ownership
replay at 40 Capture/s, 100 live Recall/s and 12 historical
reads/s with 960 prefilled rows. Cutoffs, durable publication,
FIFO and exact Flat retrieval were unchanged. All 7,680
Captures and 19,200 live Recalls met 100 ms. Capture replay,
returned journal reopen, cutoff controls, and all 384 native
oracle checks passed.

| Seed | Clock | History p99 off / on (ms) | History misses off / on (of 288) | All-lane trace screen |
| --- | --- | ---: | ---: | --- |
| 672804213 | Aligned | 36.56 / 40.35 | 60 / 62 | Fail |
| 672804213 | Shifted | 19.42 / 20.52 | 2 / 4 | Fail |
| 91815542 | Aligned | 38.80 / 37.09 | 71 / 72 | Fail |
| 91815542 | Shifted | 20.33 / 22.32 | 3 / 3 | Fail |

All four new traces failed the predeclared perturbation
screen, unlike the earlier, lighter aligned ownership traces.
These phase measurements therefore describe the instrumented
fixture; they are not an untraced latency estimate.

| Seed | Clock | Capture groups logged | Native storage / event hold | WAL sync interval / event hold | Native storage p95 ms | Event wait overlapping sync ms | Receipt wait overlapping sync ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 672804213 | Aligned | 1,110 | 86.7% | 83.0% | 4.97 | 63.26 | 40.32 |
| 672804213 | Shifted | 1,292 | 88.0% | 85.2% | 4.70 | 28.74 | 31.18 |
| 91815542 | Aligned | 1,087 | 87.2% | 83.7% | 5.22 | 68.50 | 36.94 |
| 91815542 | Shifted | 1,277 | 88.4% | 85.6% | 4.68 | 21.95 | 42.24 |

Group totals include prefill and the before-reap fixture
writes, 1,930 inserted rows per traced process. The overlap
columns instead sum only over the 12 slowest offered
historical reads per traced wave. The two lock columns are
separate measurements, not additive savings. The measured
sync interval runs from append completion through the
existing WAL sync call. It is nested within native storage.
No automatic checkpoint mark pair took at least 1 ms.
Catalog and graph publication were not the dominant measured
work. These observations do not establish the causal latency
reduction from avoiding any particular sync.

**Decision:** keep the existing baseline. Try reducing sync
frequency with bounded aggregation outside the locks, not
removing sync or acknowledging earlier. Preserve the ready-only
control and time a solitary Capture from its original offer.
Every arm still failed the combined historical/restart gate.
See [next experiment](NEXT.md).

Re-score with `node score.mjs | diff -u summary.json -`,
test the partition with `node --test schedule.test.mjs`, and
replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.
