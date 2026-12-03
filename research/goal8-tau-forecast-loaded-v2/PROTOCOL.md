# Forecast-trained polls against a tuned timer under native Go load

Use the direct two-lane result publisher, 12 ms offered issue spacing,
64 issues, four Recall lanes and the same enabled audits. No
completion hints and no asynchronous queue candidate. All arms
register the same jobs and score the same oracle tape. Read and
acknowledge only from the durable journal. Result deadline remains
60 ms; every policy has a last scheduled check at 56 ms. Recall
deadline remains 100 ms.

Compare the established 12/24/36/48/56 ms fixed control, a tuned
per-context phased timer, and a per-context forecast plan. The timer
gets the same two contexts and calibration sample as forecast. Fit
both independently in each context on 512 simulated completed or
no-event jobs, prior to timed trials and with a distinct seed domain.
Add 6 ms to simulated source readiness as a fixed, imperfect proxy
for journal visibility. Minimize checks plus detection lag divided
by 12 ms. A no-event pays for each scheduled check but has no lag.
This is a declared synthetic utility, not a measured cost conversion.

Use at most five polls, first at 8-22 ms, adjacent gaps at least
6 ms and at most 22 ms, plus the common 56 ms slot. A phased timer
has one fixed step until that terminal slot. Forecast may vary
intermediate gaps. Comparison is to both timers, not to an
untuned pooled timer alone. Neither plan uses per-job outcomes.

Hold out four blocks in each of stable and delayed regimes, with
arm order rotated by block; race smoke uses block zero. In stable
streams, contexts differ in which of several result timing bands
they usually produce. Under delay, materialized results shift
7-10 ms later without advance notice; the same policies stay frozen.
Report offered-time deadlines, checks, conditional lag from
confirmed publication return (with zero floor), publication timing,
and Recall p99. A control arm is usable for a block only if every
eligible result was acknowledged by deadline; no selective omission
of failed blocks from the promotion decision.

Require a usable calibrated timer and stock control in every block,
no fewer timely results or Recalls, no more checks, at least 5%
lower check-plus-delay cost (when all results are timely), and at
most 5% higher Recall p99 compared to the better timer on the
declared cost. Each regime must pass independently. Report timing
repeats descriptively, not as population inference. No production,
external data, policy activation or real-task utility claim.
