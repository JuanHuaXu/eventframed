# Goal 8: Exact view reuse cuts repeated work, not Capture queueing

Matched one-slot pipeline arms, with and without exact installed-view
receipt reuse:

| Race arm | Wave 1 timely Capture / 96 | Resumed timely Capture / 96 | Resumed ACK / 96 | Resumed exact Recall in 100 ms / 400 | Reuse hits across both waves (before / after lock) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control 1 | 95 | 61 | 79 | 400 | 0 / 0 |
| Reuse 1 | 92 | 66 | 83 | 400 | 0 / 59 |
| Reuse 2 | 94 | 63 | 83 | 382 | 0 / 59 |
| Control 2 | 91 | 60 | 78 | 400 | 0 / 0 |

In both ordinary candidate runs, three and seven publications were
elided, all after waiting for the lock. Every ordinary arm met both
deadlines in both waves. The 18 late Recalls in the second race
candidate all returned valid HTTP 200 results; the first and last were
among offers 328 through 356, outside the 2,475 ms attribution window.
This run does not attribute their cause. Every ACK retired and replayed
exactly. Peak image count was 20. Every accepted audit completed and none
failed; race candidate p95 completion age was 95--99 ms versus
80--82 ms in controls, with fewer accepted audits (296--308 versus
322--324). Race exit-to-ready was 100--106 ms versus 99--104 ms.

| Race resumed window, aggregate milliseconds | Control range | Reuse range |
| --- | ---: | ---: |
| Capture publication lock wait | 678--916 | 681--685 |
| Capture pin/build | 878--1,034 | 664--699 |
| Seal publication lock wait | 126--211 | 18--45 |
| Reclaim wrapper | 707--808 | 789--791 |

These overlapping spans describe completed stages, not critical-path
time or a causal decomposition. Capture publication samples were 78 in
both controls versus 82--83 for reuse; reclaim rows were 70--74 versus
76--78. The paired result does not establish latency non-inferiority.

The exact-witness guard passed for matching, malformed, wrong ID,
revision, digest, retired, and stopped cases in both builds. Existing
recovery and pipeline guards passed with no race report. Reuse does not
change storage commit or placement publication; the tests do not
establish power-loss durability.

**Decision: component evidence only; no baseline change.** The installed
route can satisfy many waiting Captures without another build. Here, no
receipt was covered before its caller first queued, and the post-lock
check cannot remove that queueing. Carry forward the exact witness, not
the serving policy. A separate rescue should test bounded notification
on successful view binding so already-covered callers can return
without waiting for the publication mutex. Keep the direct path for
uncovered receipts, test cancellation and stop, and trace late Recall
and audit admission separately rather than charging them to the sampled
publication window.
