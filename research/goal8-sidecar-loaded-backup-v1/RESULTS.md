# Fenced backup restored; removing the fence stalled serving

This run used real pinned EventFramed handlers in-process with a corpus-bound
SQLite DELETE/FULL journal, four Recall workers, and ready-only historical
audits. Each ordinary wave offered 80 Captures, 200 Recalls, and 24 audits
over a two-second foreground window (40 Capture/s and 100 Recall/s).

| Completed matched waves | Fenced seal and verified restore | Capture p99, no backup to fenced | Recall p99, no backup to fenced |
| --- | --- | --- | --- |
| Steady, seed 108127 | Yes | 11.51 to 24.32 ms | 12.17 to 41.74 ms |
| Steady, seed 498331 | Yes | 10.49 to 29.37 ms | 11.40 to 47.36 ms |
| Clustered, seed 108127 | Yes | 37.40 to 67.92 ms | 43.59 to 69.02 ms |

All eight completed waves met absolute deadlines, including all 192 audit
offers. The three fenced copies took 37.02-53.64 ms. Each verified the
restored corpus prefix and exact journal, including acknowledged
pre-offer receipts. Each fenced wave missed the 5% p99 relative guard.
The two optimistic steady copies returned stale without sealing. The
clustered optimistic wave timed out at three minutes; the remaining
ordinary waves and the race replay did not run. The eight completed waves
are not a full-matrix estimate. A timeout is a failed attempt, not a latency
observation to average with the completed waves.

The timeout stack shows the index serialization callback blocked
reacquiring the database read lock while Capture was queued for the
database write lock. In pinned LibraVDB v1.6.13, Database.Backup holds
that same read lock through Engine.Backup. A queued writer prevents the
nested read acquisition, while Recall receipt writers also wait behind
Capture's Store fence. This is a liveness failure of this experimental
unfenced backup arrangement, not evidence of production downtime.

The separate directed controls rejected corpus or journal movement and
restored an idle optimistic copy. Those pass results do not rescue live
liveness or backup progress. Keep paired backup fenced and treated as
maintenance; keep off the serving path unless a snapshot/export design
with safe lock ordering meets progress and serving gates. No release or
production baseline change.

`node score.mjs | diff -u summary.json -` rescores the interrupted run.
Replay with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO` from
the checkpoint branch. The runner stops on failure and only runs the
race build after a successful ordinary suite.
