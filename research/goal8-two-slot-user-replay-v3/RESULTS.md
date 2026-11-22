# Fresh audits-on replay: quick completions, one stale job, serving misses

The pinned two-slot fixture served all 21,600 synthetic offers with no
errors or refusals (Mac16,10, macOS 27.0.1, Node v26.8.1). Serving latency
is measured from the scheduled offer to the response.

| Offered per second | Recall p99 | Capture p99 | Delete p99 | Over 100 ms |
| ---: | ---: | ---: | ---: | ---: |
| 60 | 19.55 ms | 36.32 ms | 32.01 ms | 16 |
| 120 | 20.22 ms | 27.58 ms | 25.62 ms | 0 |
| 180 | 43.67 ms | 25.80 ms | 25.70 ms | 0 |
| Pooled | 32.20 ms | 31.63 ms | 29.46 ms | 16 |

The 16 misses comprised 13 recalls, two captures and one delete.
The worst response was 352.03 ms. Fifteen misses overlapped the
245.98 ms primary checkpoint near 179.03 s; one did not. This repeats
the serving tail issue and does not establish a causal audit penalty.

Of 2,725 accepted audit jobs, 2,724 completed successfully and one was
marked stale. No failures, capacity drops or pending jobs after drain;
14,555 nominations were deduplicated. The strict freshness verifier
fails on the stale outcome despite fast successful completions.

| Successful audit measurement | At most 100 ms | Over 100 through 500 ms | Over 500 ms |
| --- | ---: | ---: | ---: |
| Admission through successful completion | 2,408 | 316 | 0 |
| Queue wait | 2,436 | 288 | 0 |
| Worker execution | 2,724 | 0 | 0 |

The successful completion p50 is at most 100 ms; p95 and p99 lie in
(100, 500] ms. One job remained at the first post-load poll and the
drain was observed 28.04 ms later; that does not measure the job's age.

All 17,280 recall digests and hit flags matched the archived parity arm.
No restart differences; the retired-ID retry returned HTTP 410. Sampled
total file peak was 156.66 MiB, above the 64 MiB screen.

**Baseline decision:** No change. Keep the successful-job timing and
the checkpoint-overlap witness. Investigate stale-job attribution and
checkpoint isolation separately before promotion.

[Protocol](PROTOCOL.md) | [Verification](verified.json) | [Raw trace](run.json.gz)
