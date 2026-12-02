# Waiting once for a relevant pending write cuts stale work, not all misses

**Retain as feedstock; do not move the baseline.** The candidate
passed all four ordinary screens and both 50%-live race screens.
It failed both 25%-live race screens. All four race candidate
first ACKs were under 100 ms, but live conflicts remained.

| Race mix / policy | First ACK (ms) | Timely history | Timely live | Stale attempts | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- | --- |
| 25% immediate | 101.40, 98.19 | 300, 300 | 98, 93 | 60, 75 | 61.66, 56.34 | 190, 188 |
| 25% wait | 99.08, 99.66 | 300, 300 | 97, 98 | 37, 34 | 53.51, 70.16 | 202, 196 |
| 50% immediate | 96.37, 100.30 | 200, 200 | 189, 184 | 146, 144 | 64.82, 73.16 | 79, 104 |
| 50% wait | 98.25, 96.21 | 200, 200 | 195, 192 | 71, 69 | 59.73, 54.45 | 177, 178 |

Values are in mirrored pair order. The history/live denominators
are 300/100 and 200/200. All blocks met 160/160 Capture deadlines.
No Recall was queue-refused or returned late. A timely audit
completed within 25 ms of enqueue. Packet p99 excludes conflicts,
which remain in the original-offer denominator. The lighter
race pairs failed on a loss of one timely live offer in the first
and a packet-p99 regression over 10% in the second.

Across all race pairs, stale attempts fell from 425 to 211 and
terminal conflicts from 36 to 18. The 238 observed waits ended
with 156 notifications and 82 timer expiries. Seventeen of the
waited requests still conflicted. The observed p95 wait was
8.16--8.51 ms; the 8 ms timer is a scheduled budget, not a hard
scheduling bound. The notification means that the native
request resolved, not that its payload can be trusted without
the normal durable pin and final journal check.

All ordinary Capture and Recall offers met their deadlines.
Ordinary stale attempts fell from 166 to 43. No historical
request waited in this fixture. Waits are selected by observing
pending work and are not an independently randomized cohort.
The loaded pairs do not establish the contribution of waiting
to every change in latency or audit yield. Do not retune the
wait budget on the same blocks.

Directed checks covered cutoff equality, future-write bypass,
caller time limits, timeout, notification and cancellation.
Both Go suites also passed the inherited parked-native and
dual process-kill checks, exact journal and receipt replay,
and the 104-receipt crash cut. Both passed without race reports.
The next test should shorten active-file search against the
verified published view rather than add more wait or retry time.
No production or network test.

Replay with `bash research/goal8-archive-pending-wait-v1/run.sh OUT`.
Rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, isolated build
storage and module downloads disabled.
