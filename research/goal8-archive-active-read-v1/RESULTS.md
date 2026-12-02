# Pinned receipts remove the active native reader from Recall

**Retain as the strongest serving candidate, not the joint baseline.**
The receipt path improved live stress delivery in all four pairs
and passed three of four combined screens in each build. The
failed pair in each build missed the relative audit-yield guard.
The absolute serving gate still missed one live offer.

| Race mix / path | First ACK (ms) | Timely historical | Timely live | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- |
| 25% native | 99.22, 97.15 | 300, 300 | 97, 96 | 58.57, 60.39 | 178, 192 |
| 25% receipt | 97.13, 98.57 | 300, 300 | 100, 100 | 41.68, 46.39 | 188, 179 |
| 50% native | 98.04, 99.72 | 200, 200 | 192, 193 | 59.72, 64.18 | 72, 59 |
| 50% receipt | 98.79, 97.82 | 200, 200 | 199, 200 | 57.45, 55.27 | 78, 109 |

Each row shows the two paired blocks, with 100 live offers at 25%
and 200 at 50%. All Captures and historical Recalls were timely;
all ordinary live Recalls were timely. No refused or late packets
were observed. The candidate's one live miss was a snapshot
conflict, versus 22 conflicts under native reads. The ordinary
fail was 242 versus 257 timely audits (94.2%); the race fail
was 179 versus 192 (93.2%), below the frozen 95% guard.

Across the four race blocks, stale attempts fell from 407 to 324.
Live request timers summed about 2.00 s inside the native mutable
search path in controls, versus 0.66 s inside active receipt reads
in candidates. Those counts are overlapping totals across
workers and attempts, not elapsed wall time. The candidate used
920 active receipt reads with zero fallback; the directed guard
deliberately removed a ready witness to test native fallback.
The scan still scores every eligible active row; it avoids the
active database lock rather than changing the scoring formula.

Independent directed reruns checked native payload, ordering and
score parity on normalized and non-normalized queries, ties,
cutoff equality and bounded K. They witnessed the receipt path
with a native write parked before ready publication, and verified
that the pending row stayed invisible. Both builds also passed
the pending crash cuts and the loaded 104-receipt recovery and
exact journal checks. These are bounded, unquantized cosine
fixture results, not a general HNSW, quantization or socket claim.

Next hold this exact read path fixed and compare audit admission
and freshness under independent offered schedules. The measured
foreground gain does not imply the remaining audit gate will pass
without qualification. No shipping change or deployment.

Replay with `bash research/goal8-archive-active-read-v1/run.sh OUT`.
Set `EF_ARCHIVE_ACTIVE_GUARD_ONLY=1` for the directed-only pass.
Rescore decompressed load traces with `node score.mjs OUT`.
Apple M4, Go 1.27.4, scratch build cache, offline Go modules.
