# Index rebuild dominates sampled long off-checkpoint commits

The fresh audited two-slot HNSW replay recorded four off-checkpoint
delete commits lasting at least 50 ms. All four contained an index
rebuild. Three met the predeclared 80% dominance threshold:

| Commit | Index rebuild | Share |
| ---: | ---: | ---: |
| 53.89 ms | 48.42 ms | 89.8% |
| 63.74 ms | 56.26 ms | 88.3% |
| 68.86 ms | 60.52 ms | 87.9% |
| 56.17 ms | 43.40 ms | 77.3% |

The new probe recorded 476 index-rebuild and three storage-commit
spans of at least 20 ms across the run. No storage-commit or WAL-sync
span was recorded inside these four long commits; this is not zero
sync time or proof that sync never drives a burst. The original and
additional trace sets contained 1,855 and 479 records after filtering;
these numbers do not prove lossless collection. The previous trace's
122.85 ms delete commit cannot be retroactively attributed to rebuild.

The 21,600-offer replay had 182 responses over 100 ms (161 outside
checkpoint overlap), ten harness rejects, and a 917.78 ms worst
response. Recall/capture/delete p99 were 102.18/38.02/41.30 ms.
The four measured long commits do not explain all those misses.
Of 2,713 accepted audits, 2,710 completed within one second, three
went stale, and none failed or remained pending. Separate from that,
20 nominations were dropped at capacity.

All 17,256 common recall digests and hit flags matched the archived
arm. Full-offer parity was unavailable; restart probes matched and
the retired-ID retry returned HTTP 410. The verifier rejected an
incorrect candidate hash, and the focused transaction, receipt,
reopen and analyzer checks passed.

**Baseline decision:** No change. The mixed workload extends the
[concentrated writer evidence](../goal8-writer-index-capacity/RESULTS.md):
index rebuild is a measured pre-commit cost worth removing. A
prepared incremental index or bounded committed overlay should be
tested against as-of retrieval, retirement, and reopen parity.
Swapping indexes unconditionally would ignore the earlier
[Flat retrieval and audit-breadth losses](../goal8-flat-audited-serving-v1/RESULTS.md).
Production was untouched.

[Protocol](PROTOCOL.md) | [Phase report](subphases.json) | [Verifier output](verified.json) |
[Trace](probe-1.json.gz) | [Tests](tests.txt)
