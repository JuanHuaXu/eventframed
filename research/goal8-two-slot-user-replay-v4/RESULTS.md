# Two-slot replay: fast audit execution, worse serving tail

Fresh audits-on replay of [v3](../goal8-two-slot-user-replay-v3/RESULTS.md)
on Mac16,10, macOS 27.0.1, Node v26.8.1. Serving latency runs from
scheduled offer to response; rejects are counted separately.

| Offers/s | Recall p99 | Capture p99 | Delete p99 | Responses over 100 ms | Harness rejects |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 60 | 25.57 ms | 70.80 ms | 36.68 ms | 31 | 0 |
| 120 | 26.14 ms | 34.95 ms | 32.73 ms | 5 | 0 |
| 180 | 202.17 ms | 55.39 ms | 49.99 ms | 187 | 3 |
| Pooled | 135.66 ms | 44.00 ms | 39.94 ms | 223 | 3 |

Of 21,600 offers, 21,597 completed. All three rejects hit the load
harness's outstanding-offer limit, not a daemon refusal. The 223 late
responses comprised 217 recalls, three captures, and three deletes;
the worst was 648.82 ms. Only 28 misses overlapped the observed
431.93 ms primary checkpoint. This is a broader tail failure than
v3's 16 misses, 15 overlapping its checkpoint. Overlap does not
establish causation, and this run does not isolate the cost of audits.

Of 2,706 accepted audits, 2,704 completed successfully, two went stale,
and none failed or remained pending after drain. Another 14,538
nominations were deduplicated and 34 were dropped at audit capacity.

| Successful audits | At most 100 ms | Over 100 through 500 ms | Over 500 through 1,000 ms |
| --- | ---: | ---: | ---: |
| Admission to completion | 2,271 | 430 | 3 |
| Queue wait | 2,292 | 409 | 3 |
| Worker execution | 2,704 | 0 | 0 |

Successful completion p50 was at most 100 ms; p95 and p99 were in
(100, 500] ms. This run measures bucket bounds, not exact audit
percentiles. The strict freshness check still failed because not
every accepted job completed successfully.

The 17,278 comparable recall outputs matched the archived parity arm;
two rejected recalls left full parity unverified. No differences in
the restart probes; retired-ID retry returned HTTP 410. Sampled file
peak was 156.36 MiB, above the 64 MiB screen.

**Baseline decision:** No promotion. Keep the off-checkpoint tail
witness and separate queue/worker age measurements. The next diagnostic
should attribute the off-checkpoint recall stalls before changing
either admission limit.

[Protocol](PROTOCOL.md) | [Verification](verified.json) | [Raw trace](run.json.gz)
