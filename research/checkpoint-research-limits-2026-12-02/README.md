# Research checkpoint: acquisition, freshness, and coverage limits

This checkpoint adds three isolated studies to the previously published
packing and audit checkpoint. It does not change the daemon, the shipping
baseline, or lab and production configuration. In-progress experiments are
not part of this publication.

| Goal | Study | Result |
| --- | --- | --- |
| 4 | [Feature-coverage scheduling](../goal4-coverage-expedite-v1/RESULTS.md) | Better pair coverage at the same attempt count did not pass the recovery gates. Retain matched stopping as a control. |
| 6 | [Audit deadline replay](../goal6-audit-budget-replay-v1/RESULTS.md) | With the tested FIFO ordering and unchanged dispositions, even zero work after readiness does not satisfy the freshness requirement. This is a trace-based counterfactual, not a measured speedup. |
| 7 | [Paid-scout detection limit](../goal7-scout-detection-limit-v1/RESULTS.md) | Advancing the same four scouts after a miss did not rescue silent midpoint shift detection. Retain the observable epoch reset, not the burst rule. |

The Goal 4 archive contains generated feature and outcome traces, the Goal 6
replay uses synthetic workload timing traces, and Goal 7 enumerates independent
Bernoulli paths. None is an untouched agent-outcome result or evidence of
production readiness. The latest published placement checkpoint remains
[separate](https://github.com/JuanHuaXu/eventframed/tree/bca5877e8c004f9f55a00a954d137bcac0a31e44).

Run the Node test and scoring commands in each linked study to verify the
archived results offline. The checkpoint includes the sibling replay inputs
and source modules needed by those commands.
