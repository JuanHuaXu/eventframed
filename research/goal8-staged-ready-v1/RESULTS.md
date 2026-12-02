# Goal 8: Reopen with a verified free admission slot

Two mirrored full-drain/staged comparisons per build, both beginning
with a real SIGKILL while eight acknowledged rows were still unplaced.
The second pass added the pinned-remainder Recall assertions; the
timed code and workload were unchanged.

| Build | Exit to ready, full drain | Exit to ready, staged | Exit to first fresh ACK, full drain | Exit to first fresh ACK, staged |
| --- | ---: | ---: | ---: | ---: |
| Ordinary | 78.7-91.1 ms | 62.4-65.6 ms | 84.8-98.0 ms | 69.8-74.8 ms |
| Race | 126.2-135.8 ms | 95.2-99.3 ms | 134.9-144.1 ms | 110.7-115.0 ms |

Ranges are four observed values per policy/build, not confidence
intervals. Readiness-to-ACK took longer in the staged arms, but the
earlier readiness more than offset it in each comparison. The first
ACK is a fresh HTTP Capture, not a replay. The race-instrumented
end-to-end first ACK still exceeded 100 ms from process exit.

The separate witness kept four verified old rows in append and
confirmed a fresh ACK plus exact Recall for all eight old rows at a
current cutoff and for three rows at a historical cutoff. Both builds
passed. Both also refused startup before opening the socket when a
committed append intent was corrupted. Across the timed runs,
all eight old receipts and payloads survived, all old markers
retired, and as-of Recall remained correct. Existing drain, receipt
rollback, warm handoff, and pair reclaim resume guards passed.
No race reports.

**Decision: keep staged startup as a restart candidate, not a
new baseline.** Test sustained jittered Capture and Recall starting
at readiness after an actual full-backlog kill, with the normal worker
running and background audits enabled. Score offers during background
catch-up as well as after it. Extend the startup fault matrix to
missing native records, digest/payload divergence, and mixed
committed and incomplete intents. This experiment tests process
death and one fresh Capture, not power loss or loaded recovery.

The `final-*.txt.gz` traces include the extra Recall witness and can
be decompressed to `ordinary.txt` and `race.txt` for `score.mjs`.
The pilot traces are retained separately without that witness.
