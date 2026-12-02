# Bounded audit starts and a proved cutoff recover useful audit work

**Retain as feedstock, no baseline move.** The combined policy passed
one of two ordinary mirrored screens. Both builds passed the targeted
Go suite, including the directed proof checks and restart, cutoff,
receipt and durable-journal assertions. No race report was emitted.

## Resumed ordinary blocks

Each column with two values lists blocks 1 and 2 in mirrored pairs.
Timely audit means successful completion within 25 ms of enqueue;
timely Recall and Capture are measured from the original offer.
All ordinary arms met 160/160 Capture deadlines.

| Policy | Timely audit | Completed / accepted audit | Timely Recall / 400 | Packet p99 (ms) | First ACK (ms) | Screen |
| --- | --- | --- | --- | --- | --- | --- |
| Idle/exact | 130, 130 | 130/221, 130/223 | 398, 396 | 89.11, 94.61 | 35.76, 41.34 | Control |
| Bounded/exact | 181, 190 | 181/245, 190/237 | 397, 393 | 85.09, 116.74 | 41.89, 43.24 | 0/2 |
| Idle/as-of | 146, 140 | 188/205, 190/210 | 395, 396 | 120.95, 99.53 | 42.12, 42.89 | 1/2 |
| Bounded/as-of | 214, 197 | 219/246, 209/245 | 398, 396 | 75.08, 85.47 | 42.87, 41.85 | 1/2 |

The combined policy raised timely audit yield by 65% and 52% and
improved packet p99 in both blocks, with equal timely Recall counts.
First ACK was 19.9% slower in block 1 versus its control, exceeding
the predeclared 10% guard. These paired observations do not isolate a
causal restart penalty. Compared with idle/exact, combined completed
audit p95 rose from 4.08--5.38 ms to 19.37--26.95 ms, while p95 over
all accepted terminal outcomes fell from 80.90--86.93 ms to
24.08--30.14 ms. More successful jobs does not imply less latency
among successful jobs; idle/as-of alone illustrates this with
87.81--118.95 ms completed-audit p95.

## Resumed race stress

Idle/exact completed 0/4 accepted audits in each block, with stale
terminal age p95 of 4.35--4.37 s. Bounded/exact completed 24/52 and
19/43; bounded/as-of completed 39/39 and 37/37, of which 39 and 33
met the 25 ms freshness screen. No non-stale failure occurred in the
resumed arms. The combined policy still served only 6/400 timely
Recalls in each block versus 10/400 and 15/400 in controls; timely
Captures were 69/160 and 110/160 versus 71/160 and 83/160. First ACK
was 134.66--137.85 ms. The background rescue does not fix foreground
saturation and does not establish useful downstream discoveries.

The archive proof only covers the fixture's bounded append motion
with an unchanged delegate and does not implement general deletion
or policy-version recovery. Negative controls reject equal-cutoff,
backdated, missing, oversized, reversed and incompatible motion.
The proof does not authorize applying an audit to live state.
Next reduce foreground nomination cost and qualify the audit policy
with separate restart and serving replication rather than tuning the
20 ms budget on these pairs.

Replay with `bash research/goal8-archive-audit-admission-v1/run.sh OUT`
using an existing output directory. It reconstructs the pinned archive
handler lab in scratch storage with downloads disabled. The recorded
run used Go 1.27.4 on an Apple M4. Decompress each archived trace to
its original `.txt` name and run `node score.mjs OUT` to verify the
included scores.
