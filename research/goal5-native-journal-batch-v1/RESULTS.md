# Ready-only journal grouping improves stressed serving, not the joint gate

All 16 waves passed the existing receipt, cutoff, packet and
journal checks. Both builds also passed forced pre-commit rollback
(including a dependent duplicate), changed-body conflict, equal-cutoff
rejection, and an offer/shutdown race with persisted disposition.
Every resumed arm met all 160 Capture deadlines with full audits on.

| Build | Schedule | Timely Recall, direct / batch (of 800) | Batch rows / durable writes | Capture p99 ms, direct / batch | Timely audits, direct / batch | Joint pass |
| --- | ---: | --- | --- | --- | --- | --- |
| Ordinary | 2801 | 800 / 800 | 800 / 790 | 17.15 / 46.52 | 318 / 299 | No |
| Ordinary | 2843 | 800 / 800 | 800 / 796 | 28.83 / 35.42 | 315 / 303 | No |
| Ordinary | 2851 | 800 / 800 | 800 / 798 | 32.84 / 19.47 | 307 / 312 | Yes |
| Ordinary | 2861 | 800 / 800 | 800 / 795 | 35.66 / 32.75 | 311 / 301 | Yes |
| Race | 2801 | 792 / 796 | 796 / 693 | 53.79 / 34.31 | 143 / 162 | No |
| Race | 2843 | 797 / 799 | 800 / 706 | 46.09 / 39.81 | 156 / 160 | No |
| Race | 2851 | 796 / 798 | 798 / 708 | 47.45 / 41.63 | 163 / 168 | No |
| Race | 2861 | 796 / 797 | 797 / 711 | 47.38 / 38.73 | 153 / 162 | No |

No batch queue offer was refused. Race candidates wrote 10.8-12.9%
fewer durable groups than one write per committed new row would
require and met all four relative guards. Every race candidate still
missed the absolute live Recall and first-ACK targets; all historical
Recalls met the target. Batch race restart-to-ready took 90.410-92.033
ms, and first ACK 101.717-105.084 ms. Direct first ACK also missed all
four. This path changes resumed journaling, not the restart verifier.
Ordinary grouping was sparse (0.25-1.25% fewer writes) and did not
reliably save serving time.

**Decision:** keep batch amortization as a stressed-workload component,
not a baseline change. Do not add a gather delay to improve fill
without considering ordinary regressions. Test the restart/first-ACK
budget separately and preserve the exact archive/readiness proof.
The pre-resume 104-receipt process kill does not exercise an active
batch; injected rollback and graceful resumed reopen do not prove
crash- or power-loss recovery of in-flight batches. No deployment
or agent utility is established.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`. Rescore archived logs
with `node score.mjs .`. The runner removes its own Go cache.
