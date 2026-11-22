# Audit freshness passed; strict serving latency failed

Fresh process and store, same pinned synthetic workload (Mac16,10,
macOS 27.0.1, Node v26.8.1). All 21,600 offers completed without
errors or refusals. Serving latency is schedule-to-response.

| Offered per second | Recall p99 | Capture p99 | Delete p99 | Over 100 ms |
| ---: | ---: | ---: | ---: | ---: |
| 60 | 18.63 ms | 34.28 ms | 31.51 ms | 11 |
| 120 | 20.89 ms | 27.43 ms | 26.37 ms | 1 |
| 180 | 54.38 ms | 27.01 ms | 28.71 ms | 13 |
| Pooled | 41.87 ms | 31.86 ms | 30.22 ms | 25 |

The misses were 22 recalls, two captures and one delete. The worst
response was 279.30 ms. Eleven misses overlapped the 206.16 ms primary
checkpoint at 179.027 s; 14 recalls missed outside that checkpoint.
The previous same-fixture replay had eight misses, all overlapping the
checkpoint. This run does not isolate the cause of off-checkpoint misses
or estimate the incremental cost of audits.

| Accepted audit measurement | At most 100 ms | Over 100 through 500 ms | Over 500 ms |
| --- | ---: | ---: | ---: |
| Admission to successful completion | 2,415 | 308 | 0 |
| Queue wait | 2,435 | 288 | 0 |
| Worker execution | 2,723 | 0 | 0 |

All 2,723 accepted jobs completed successfully; 88.7% finished within
100 ms and all within 500 ms. Admission-to-completion p50 is at most
100 ms; p95 and p99 are in the (100, 500] ms bucket. No failed, stale,
capacity-dropped or pending jobs after drain. There were 14,557 deduplicated
nominations. The poller observed the last two pending jobs settle within
54.71 ms of the first post-load sample; this is not their lifetime.

The verifier matched all 17,280 recall digests and hit flags against the
archived four-file arm, found no restart differences, and confirmed HTTP
410 for a retired-ID retry. Sampled peak total files were 126.77 MiB,
above the 64 MiB screen.

**Baseline decision:** No change. The pinned audits-on fixture clears
freshness, but not the strict serving or sampled storage screens. Diagnose
the off-checkpoint recall tail independently of the checkpoint stalls.

[Protocol](PROTOCOL.md) | [Verification](verified.json) | [Raw trace](run.json.gz)
