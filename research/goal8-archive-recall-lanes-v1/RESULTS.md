# Strict queue reservation restores historical deadlines but hurts live Recall

**No baseline move.** Reserving two historical workers and one live
worker restored every historical deadline under race stress. It
reduced live deadline attainment in both stress pairs and failed
both ordinary screens. Keep the measured isolation effect, not the
strict no-borrowing policy.

| Build / policy | Hist. on time / 300 | Live on time / 100 | Capture on time / 160 | Hist. wait p95 (ms) | Live wait p95 (ms) | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ordinary shared | 300, 300 | 96, 96 | 160, 160 | 9.52, 0.64 | 4.47, 1.00 | 93.67, 68.19 | 208, 219 |
| Ordinary split | 300, 300 | 99, 92 | 160, 160 | 0.15, 0.46 | 28.34, 78.23 | 69.78, 122.60 | 206, 212 |
| Race shared | 18, 19 | 2, 4 | 160, 157 | 355.10, 368.59 | 348.19, 340.15 | 448.43, 414.86 | 62, 64 |
| Race split | 300, 300 | 1, 2 | 160, 160 | 35.52, 25.86 | 885.67, 736.09 | 880.13, 750.46 | 99, 136 |

Values are two mirrored pairs in block order. Wait p95 includes
dispatched requests even if their snapshot later conflicts, but not
offers refused by the queue. Packet p99 excludes refusals and
conflicts. The on-time counts retain every original offer in the
denominator. Timely audits finish within 25 ms of enqueue.

Race historical queue refusals fell from 110 and 94 to zero in both
candidate pairs. Live refusals rose from 34 in both controls to 72
and 68. The improvement was redistribution, not proof of sufficient
live processing capacity. Under ordinary timing there were no queue
refusals in either class. Split first ACK was 41.33 and 39.08 ms
versus 43.33 and 40.49 ms ordinary, and 138.57 and 138.43 ms versus
135.21 and 136.35 ms under race. No pair failed the relative startup
guard; these observations do not establish general non-inferiority.

The directed test verified independent saturation in both directions,
equal aggregate capacity, FIFO dequeue order and no loss on close.
The load verified the 104-receipt crash cut, final receipt replay,
exact cutoff membership and durable journals. Both targeted Go
suites passed with no race reports. Late decoding and audit policy
were identical between arms; queue policy exists only in the test
driver. These are not network or production measurements.

Next compare a shared worker pool with bounded borrowing and a
historical reservation under the same original-offer accounting.
Measure live execution separately from wait and confirm against
an altered load mix before recommending an admission policy.

Replay using `bash research/goal8-archive-recall-lanes-v1/run.sh OUT`
with an existing output directory and the pinned archive-handler
dependencies. The runner uses disposable build storage and disables
module downloads. Decompress the archived traces to the original
`.txt` names and rescore with `node score.mjs OUT`. Recorded on
Apple M4 with Go 1.27.4.
