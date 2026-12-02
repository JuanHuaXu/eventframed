# A deadline-budgeted fourth pin recovers some work, not reliably

**Keep the fixed three-pin lab baseline.** The candidate won both
25%-live race pairs but failed one of two 50%-live race pairs and
three of four ordinary screens. Neither policy passed the absolute
race serving and startup targets. No shipping or configuration
change.

| Race mix / policy | Timely history | Timely live | Live conflicts | Late live packets | Fourth pins | Timely fourth packets | Timely audits |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25% fixed | 300, 300 | 74, 81 | 26, 18 | 0, 1 | 0, 0 | 0, 0 | 135, 152 |
| 25% budget | 300, 300 | 83, 90 | 13, 9 | 4, 1 | 10, 12 | 3, 4 | 143, 167 |
| 50% fixed | 200, 199 | 168, 166 | 31, 24 | 1, 10 | 0, 0 | 0, 0 | 94, 81 |
| 50% budget | 189, 200 | 140, 179 | 25, 15 | 35, 6 | 12, 15 | 1, 4 | 71, 80 |

Values are mirrored pair order. At 25% live, denominators are
300 history and 100 live. At 50%, each class has 200 offers.
All resumed ordinary and race blocks had 160/160 timely Captures
and no Recall queue refusals. Audits count those completed
within 25 ms of enqueue.

There were 49 extra pins, 23 of which produced packets: 12 on time
and 11 late. Another 36 attempts were denied a fourth pin by the
budget. The two main-mix net gains of nine timely live packets each
do not equal fourth-pin recoveries; the paired load runs produced
different contention. At 50% live one candidate lost 28 timely live
and 11 timely historical responses even as its live conflicts fell.
A 20 ms budget screens starts; it does not bound execution time.
The blocked and late counts do not prove that the extra work alone
caused the run-to-run difference.

In ordinary builds, all 400 Recall offers met deadline in each
block, and the fourth pin never ran. The failed ordinary screens
came from paired packet-p99 and/or timely-audit variation and cannot
be attributed to executed fourth attempts. Neither ordinary nor
race pairs missed the relative first-ACK guard; absolute race
first ACK was 147.60--150.57 ms. In the earlier fresh-repin trace,
readiness itself consumed 135--137 ms of about 146--147 ms to first
ACK. Next attribute pre-ready ownership, metadata open and archive
verification before changing the restart path.

Both targeted Go suites passed. The directed guards cover the time
boundary, missing offer metadata, earlier caller deadline,
cancellation and a forced stale pin. The loaded tests kept the
exact journal fence, same 104-receipt process cut, cutoff membership,
and final acknowledged receipt replay. Two pairs per mix do not
establish a general latency bound or a production readiness claim.

Replay with `bash research/goal8-archive-repin-budget-v1/run.sh OUT`.
Rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, disposable build
storage, module downloads disabled. No production or network test.
