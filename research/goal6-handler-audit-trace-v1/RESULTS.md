# Pin acquisition, not the scan lock, explains the measured audit setup tail

The isolated test ran the pinned EventFramed Capture and Recall
handlers in-process with the actual embedded LibraVDB store.
Each arm offered 40 captures, 100 recalls and 12 audit jobs per
one-second wave. It compared four paired ordinary blocks and
one paired race block, then repeated with a second native lock
probe at snapshot resolution. Every successful historical audit
matched both tenant inventories at the latest commit published
when it entered the worker queue.

In the refined ordinary historical blocks:

| Phase | Range of per-block p95 |
| --- | ---: |
| Audit worker queue | 0.006-0.010 ms |
| Snapshot setup, including pin acquisition | 1.27-2.93 ms |
| Engine read-lock wait to resolve commit LSN | 1.27-2.92 ms |
| Snapshot setup excluding that wait | 0.025-0.068 ms |
| Historical scan read-lock wait (two scans) | 0.0003-0.0019 ms |
| End-to-end audit | 1.89-3.18 ms |

Snapshot setup and its lock wait are overlapping measures;
the other rows are separate phases and their percentiles must
not be added. Holding the real engine mutex produced over 8 ms
of measured pin-lock and scan-lock wait in directed controls.
Holding a queued job produced over 8 ms of queue delay without
a corresponding engine-lock delay. Neither held barrier was
present in a measured wave.

Clusters produced a different bottleneck for foreground serving.
Refined ordinary clustered Recall queue p95 was 35.28-38.45 ms
with historical audits and 36.26-38.97 ms with sham audits.
All ordinary foreground calls met 100 ms. The race build's
clustered wave had eight Recall misses with historical audits
and twelve with the sham, with a queue p95 above 83 ms in both.
The first race screen had ten and nine, respectively. These
small, instrumented comparisons do not establish the audit's
causal effect or release-build overload.

Across both passes, all 120 historical audits met 20 ms and
matched the offer-bound view. Another 120 sham jobs are timing
controls, not evidence. No offered requests were refused.
This clocks acquisition, not who held the mutex or whether
that holder was doing WAL sync.

**Decision:** keep separate service queue and native pin-lock
witnesses. Do not optimize scan locking or retune the quiet
admission timer for these observations. A candidate should
avoid duplicate resolution at a genuinely retained committed
position; separately test foreground queue capacity at the
same offered load. A shortcut cannot bypass the retention
pin or acknowledge a younger commit. No baseline move.

Verify both timing archives with `node score.mjs | diff -u summary.json -`.
Replay the refined probes with
`sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`. The
runner changes only disposable source copies and removes
its private Go build cache.
