# Wider Recall dispatch moved delay into the handler

Both ordinary runs used 40 Capture, 100 Recall and 12 audit
offers per second. The offered schedules, historical policy,
queue capacities, and Capture worker were unchanged across
widths. Eight and twelve workers made clustered Recall p99
worse in every matched ordinary block, even as the worker
queue shrank. The table ranges over the four clustered blocks
across the screen and repeat, using the same two seeds.

| Recall workers | Recall p99 | Queue p95 | Handler p95 | Journal writer-read-lock wait p95 | Journal insert p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 4 | 51.03-56.21 ms | 38.27-41.11 ms | 43.28-47.29 ms | 7.52-8.33 ms | 9.94-10.94 ms |
| 8 | 57.13-60.13 ms | 25.45-25.97 ms | 52.84-56.80 ms | 9.38-16.53 ms | 14.67-15.28 ms |
| 12 | 58.97-63.05 ms | about 0.01 ms | 55.68-58.71 ms | 12.73-16.48 ms | 14.99-17.72 ms |

The timing quantiles describe separate distributions and are
not additive. Journal insert includes the full native API
span; it does not isolate sync or identify the holder of
the shared Store lock. Neither wider arm passed the ordinary
relative gate; all ordinary offers met their absolute deadlines.

The clustered race runs missed 15/27/31 Recall deadlines on
the first pass and 0/28/57 on replay, for 4/8/12 workers.
The replay's 12-worker block included three HTTP 409 responses
and three late Captures; they are included in their respective
offered denominators. No race was reported. This is an
instrumented contention diagnostic, not release timing.

Across both builds, all 1,200 acknowledged Captures and all
2,997 acknowledged Recall journals reopened with their pledged
scope, and all 360 audits met 20 ms with exact offer-bound
historical parity. No audit was discarded to improve timing.
Three offered Recall requests did not acknowledge and are
not counted as recovered.

**Decision:** retain four workers as the lab control and retire
8/12-worker dispatch as a rescue for this workload. The more
promising next move is to reduce or isolate journal persistence
work while preserving exact scope, atomic acceptance, and
durable receipt before reply. Do not substitute more concurrency
for that reduction. No serving or production baseline move.

Verify both timing archives with `node score.mjs | diff -u summary.json -`.
Replay with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`
using pinned source, cached offline modules, and a disposable
Go cache. See AUDIT.md for the phase boundaries.
