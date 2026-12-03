# Full-sync journal isolation passed the ordinary handler gates

The screen and same-seed repeat used four Recall workers and
the same native index, Capture workload, ranking, and historical
audit policy. SQLite used a corpus-bound local sidecar, a single
connection, synchronous=FULL, and the existing snapshot fence
held through the durable insert. No asynchronous receipt was
acknowledged and no fallback to the embedded journal was allowed.

| Ordinary clustered metric, both runs | Native | DELETE/FULL | WAL/FULL |
| --- | ---: | ---: | ---: |
| Recall p99 | 47.53-59.18 ms | 40.99-45.59 ms | 41.46-44.06 ms |
| Capture p99 | 38.72-43.18 ms | 31.65-36.82 ms | 32.63-37.34 ms |
| Recall journal insert p95 | 9.79-10.54 ms | 1.99-2.67 ms | 1.63-2.07 ms |

DELETE/FULL cleared every frozen ordinary joint gate in both
runs. WAL/FULL cleared the first run, but missed the 5% Capture
guard in the steady 26839 repeat: 15.97 ms versus 14.83 ms.
Both cut clustered Recall latency; writer-read-lock waits were
not eliminated. Insert time is a complete lower-API span, not
a measurement of fsync alone.

All ordinary offers met their absolute deadlines. Across both
builds and runs, all 1,200 acknowledged Captures and 3,000
acknowledged Recall journals reopened with their checked scope.
All 360 historical audits met 20 ms at their offered commit.
The separate frozen-source screen reproduced 32 exact packets
and stored receipts across the three backends, with the same
digest in ordinary and race builds. This does not assert
identical visible state under live interleavings.

The directed binding tests refused missing, foreign and implicit
fallback journals. Both full-sync modes passed post-ack process
death, exact reopen, equal retry, conflicting receipt and
future-snapshot rejection; opening with the incorrect mode
failed. This was a kill after the storage acknowledgment, not
mid-commit, host crash, or power loss. The native and SQLite
files must be carried together; the WAL mode may also require
its active WAL companion. Owner creation before sidecar
initialization remains a fail-closed startup boundary.

In the clustered race subsets, Recall misses were 39/3/1 and
12/0/0 of 100 for Native/DELETE/WAL. These are instrumented
diagnostics, not release-build throughput estimates.

**Baseline decision:** use bound DELETE/FULL as the comparator
for this isolated handler fixture. Keep Native as a matched
control and WAL/FULL as a follow-up. No default, production
configuration, or release baseline changed. Before release,
qualify interrupted initialization, coordinated backup and
restoration, active-write cuts, and sustained live audit load.

Verify the archive with `node score.mjs | diff -u summary.json -`.
Replay with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.
The runner uses only pinned source and cached modules with a
disposable Go build cache.
