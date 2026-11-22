# Audit freshness passed; checkpoint serving tail recurred

Fresh pinned-fixture repeat on Mac16,10, macOS 27.0.1, Node v26.8.1.
All 21,600 synthetic offers completed with no request errors or
refusals. Serving latency is measured from scheduled offer time.

| Offers/s | Recall p99 | Capture p99 | Delete p99 | Over 100 ms |
| ---: | ---: | ---: | ---: | ---: |
| 60 | 16.88 ms | 37.79 ms | 31.01 ms | 8 |
| 120 | 21.29 ms | 27.45 ms | 27.54 ms | 0 |
| 180 | 56.53 ms | 27.57 ms | 29.28 ms | 0 |
| Pooled | 45.90 ms | 29.67 ms | 29.26 ms | 8 |

Six recalls, one capture, and one delete missed the deadline, at
slots 21240-21247. The worst was a 219.31 ms recall. All eight
overlapped the 168.77 ms primary checkpoint at 179.023 s, the same
eight slots as the shared misses in the [earlier audit toggle](../goal8-two-slot-audit-toggle-v1/RESULTS.md).
There was no off-checkpoint serving miss in this replay. This is a
repeated timing association; it does not estimate audit overhead.

| Accepted audit measurement | At most 100 ms | Over 100 through 500 ms | Over 500 ms |
| --- | ---: | ---: | ---: |
| Admission to completion | 2,403 | 321 | 0 |
| Queue wait | 2,426 | 298 | 0 |
| Worker execution | 2,724 | 0 | 0 |

All 2,724 accepted jobs completed successfully (88.2% within
100 ms, all within 500 ms). Completion p50 is in the first
bucket and p95 and p99 are in the 100-500 ms bucket. No failed,
stale, capacity-dropped, or pending jobs after drain; 14,556
nominations were deduplicated. One pending job at the first
post-load sample was observed settled 25.26 ms later. This is the
polling delay to observe an empty queue, not that job's lifetime.

The verifier matched all 17,280 recall digests and hit flags
against the archived four-journal arm, found no restart
differences, and confirmed refusal of a retired-ID retry. Sampled
total file peak was 156.66 MiB, above the 64 MiB screen.

**Baseline decision:** No change. Keep the audit freshness and
slot-aligned checkpoint evidence. The strict serving and observed
space screens still fail. Qualify checkpoint-specific rescues with
audits left on rather than using this repeat to justify removing them.

[Protocol](PROTOCOL.md) · [Verification](verified.json) · [Raw trace](run.json.gz)
