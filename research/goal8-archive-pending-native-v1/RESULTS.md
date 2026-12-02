# Detached native Capture improves live serving without weakening publication

**Retain as the leading serving candidate, not the lab or shipping
baseline.** The candidate passed all four paired race screens but
only three of four ordinary screens. It did not pass the absolute
joint gate: live conflicts remained and two race candidate
restarts missed 100 ms.

| Race mix / policy | First ACK (ms) | Timely historical | Timely live | Live conflicts | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- | --- |
| 25% locked | 100.45, 99.68 | 300, 300 | 84, 85 | 16, 15 | 79.36, 72.55 | 155, 163 |
| 25% detached | 98.29, 104.02 | 300, 300 | 94, 94 | 6, 6 | 62.94, 62.67 | 173, 185 |
| 50% locked | 99.02, 97.61 | 200, 199 | 160, 166 | 28, 23 | 107.90, 113.92 | 79, 68 |
| 50% detached | 97.67, 100.58 | 200, 200 | 194, 191 | 6, 9 | 63.13, 62.74 | 90, 97 |

Values per row are in mirrored pair order. At 25% live the
denominators are 300 historical and 100 live; at 50% they are
200 each. All runs met 160/160 Capture deadlines. All ordinary
runs met all Recall deadlines. The failed ordinary pair exceeded
the 10% relative first-ACK guard (35.99 versus 27.41 ms); every
ordinary candidate improved packet p99 and timely audits. No queue
refusals occurred. Packet p99 is conditional on returning a packet;
timely audits count completion within 25 ms of enqueue. The race
candidate had no late successful packets, but its 27 live conflicts
still count as missed offers.

Across the four race blocks per arm, stale attempts fell from
646 to 423. Invalidation while waiting for the journal owner lock
fell from 541 to 29, while invalidation before journal submission
rose from 79 to 386. The measurement identifies publication timing
relative to journal submission, not why every remaining query
took long enough to be invalidated. Live conflicts fell from 82
to 27; at 50% live, timely Recall gained 34 and 25. This supports
moving the native write, not removing the final snapshot check.

The directed barrier parked the writer after native commit and
before durable ready publication. Actual Recall returned only
published rows, persisted its journal, and rejected a new stale
journal after the pending write published. A competing Capture
was busy. Before-native and after-native process-kill cuts
respectively discarded or recovered the unresolved intent and
preserved exact replay and next revision. Both targeted Go suites
passed with no race reports; all load acknowledgments replayed
after the 104-receipt cut. These checks do not establish arbitrary
I/O failure or power-loss behavior.

Next isolate work before journal submission on the detached path,
particularly the active-file read and the time spent pinned across
an in-scope pending publication. Compare a bounded pending-aware
read strategy against this candidate without weakening eligibility,
the evidence fence, or Capture progress. No deployment.

Replay with `bash research/goal8-archive-pending-native-v1/run.sh OUT`
and rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, scratch Go build cache
and offline module cache.
