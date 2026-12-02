# Goal 8: Loaded staged restart passes serving, not image bound

Full eight-row backlog at SIGKILL. Each arm used the same jittered 96
Captures at 40/sec, 400 Recalls at 100/sec, and background audits.

| Build / policy | Exit to ready (ms) | Exit to first fresh ACK (ms) | Timely Capture / 96 | Timely exact Recall / 400 | Final images |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordinary full | 92.0-93.0 | 98.3-99.9 | 96, 96 | 400, 400 | 9, 9 |
| Ordinary staged | 58.6-66.8 | 71.7-74.9 | 96, 96 | 400, 400 | 9, 9 |
| Race full | 131.6-135.1 | 139.9-147.6 | 96, 96 | 400, 400 | 9, 9 |
| Race staged | 97.7-98.4 | 112.0-112.3 | 96, 96 | 400, 400 | 9, 8 |

Readiness was real: the first ACK improved in both builds, and every
request in the measured catch-up cohort met 100 ms (eight Captures and
17 Recalls across the four staged arms). Catch-up after readiness
lasted 29.9-31.1 ms ordinary and 41.1-46.0 ms race. Exact retirement and
duplicate receipts were verified for new and old captures. Every
successful Recall matched its independent cutoff answer; no race was
reported. The race first ACK still exceeded 100 ms from process exit.

Accepted audits all completed: 235-244 per ordinary arm and 204-216
per race arm, with zero reported failed, stale, or dropped jobs. P95
enqueue-to-completion age was 5.1-7.9 ms ordinary and 56.7-58.2 ms race;
the maximum across race arms was 885.0 ms. This is evidence for this
four-second fixture, not an audit freshness bound.

**Decision: no baseline promotion.** Staged restart retained its
startup benefit with load, but only one of eight arms passed the
joint gate: most ended at nine rather than eight images. Full drain
also missed that bound in every arm, so this result does not identify
staging as the cause. Next, record terminal image cardinalities and
the compaction selector's rejection reasons. Test a bounded idle
merge rescue without relaxing serving, restart or audit gates.
