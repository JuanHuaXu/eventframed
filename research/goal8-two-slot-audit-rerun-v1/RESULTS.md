# Two-slot admission: audit freshness passed; serving screen failed

The isolated run completed all 21,600 offers, with no rejections or request errors. Latencies include dispatch delay from the scheduled arrival.

| Offers/s | Recall p99 | Capture p99 | Delete p99 | Over 100 ms |
| ---: | ---: | ---: | ---: | ---: |
| 60 | 17.03 ms | 34.29 ms | 32.86 ms | 7 |
| 120 | 21.13 ms | 27.39 ms | 27.03 ms | 0 |
| 180 | 48.57 ms | 26.90 ms | 26.98 ms | 0 |
| Pooled | 38.14 ms | 29.30 ms | 28.17 ms | 7 |

All seven deadline misses (five recalls, one capture, one delete) overlapped the primary checkpoint; the worst was 189.07 ms. The original one-file run had nine checkpoint-overlap misses and pooled p99s of 22.48, 30.69, and 28.99 ms. The repeat does not establish a latency improvement. The observed total file peak was 157.24 MiB, also above the 64 MiB screen.

| Audit measurement | At most 100 ms | Over 100 through 500 ms | Over 500 ms |
| --- | ---: | ---: | ---: |
| Admission to completion | 2,403 | 320 | 0 |
| Queue wait | 2,430 | 293 | 0 |
| Execution | 2,723 | 0 | 0 |

All 2,723 accepted jobs completed successfully. No failures, stale jobs, capacity drops, or outstanding jobs after drain; 14,557 nominations were deduplicated. Completion p50 was at most 100 ms; p95 and p99 fall in the 100–500 ms bucket. The final outstanding job was observed settled 27.39 ms after the first post-load sample. This polling time is not its admission-to-completion time.

The verifier found zero discrepancies across 17,280 recall offers against the archived four-file arm and zero restart differences, with the retired-ID retry rejected as expected. Retain the setup as an audit-freshness reference, with no baseline promotion. Checkpoint overlap recurred, but this repeat does not isolate the cost of audits and does not establish a production latency bound.
