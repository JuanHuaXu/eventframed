# Exact source replay passes; sync-per-batch misses the serving gate

The single-writer prototype reproduced the exact accepted source across
process kills before append, during a partial frame, after sync but before
apply/acknowledgment, and after acknowledgment. Exact retries reused the
receipt. Wrong seeds and complete damaged frames failed closed. Loaded
replay recovered all six accepted batches per block, and the HTTP handler
returned scores matching the exact pinned-generation reference.

| Layout | Offered Recall/s | Broad timely, memory / journal | Sparse timely, memory / journal | Mean journal acceptance | Worst final publication age |
| --- | ---: | ---: | ---: | ---: | ---: |
| Initial | 9,000 | 1,868 / 1,674 | 971 / 898 | 4.47 ms | 91.76 ms |
| Initial | 12,000 | 1,609 / 1,375 | 825 / 735 | 4.52 ms | 96.53 ms |
| Repeat | 9,000 | 1,932 / 1,606 | 987 / 875 | 4.36 ms | 92.89 ms |
| Repeat | 12,000 | 1,561 / 1,335 | 807 / 724 | 4.58 ms | 97.94 ms |

Each row pools four matched blocks, with 533 broad and 267 sparse offers
per arm per block. Paired terminal p99 ratios ranged from 1.09x to 2.44x
(rounded); none of the 16 pairs passed the combined serving and freshness
gate. All final publication ages remained within 100 ms. This does not
establish agent utility, live daemon capacity, or power-loss durability.
The sync was inside the source lock; the experiment did not isolate the
share of the penalty attributable to that lock.

**Decision:** keep process replay as a component result. Do not promote
per-batch sync or change the comparison baseline. Test bounded group commit
or shorter lock ownership without acknowledging a batch before sync.

Run `node run.mjs NEW_OUTPUT` in this directory, with `EF_REBUILD_REPEAT=1`
for the second layout block. Run `node score.mjs NEW_OUTPUT/timings.jsonl`
or rescore either committed JSONL without repeating the timing test. The
harness uses synthetic fixtures and a disposable Go cache.
