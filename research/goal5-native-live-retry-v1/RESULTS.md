# Witness-gated retries recover individual live packets, not the joint gate

The previous six-worker startup candidate had five terminal live
conflicts. All five exhausted three repins; all 15 rejected
attempts had a witnessed eligible publication after the pin
(nine before journal submission, six during the lock window).
The new trial kept the cutoff and durable journal predicate
unchanged and allowed only bounded, new-witness retries.

Every Capture and historical Recall met its deadline in all 16
waves. All receipt, cutoff, persisted packet and audit checks
passed. Ordinary runs never activated the extension; every
ordinary live Recall met its deadline. Three ordinary pairs
passed jointly; schedule 3011 missed the Capture-p99 guard
without extension activity.

| Race schedule | Timely live (of 400), base / retry | Terminal conflicts, base / retry | Extra requests / timely successes | First ACK ms, base / retry | Joint pass |
| --- | --- | --- | --- | --- | --- |
| 3001 | 399 / 398 | 1 / 1 | 1 / 1 | 96.86 / 95.79 | No |
| 3011 | 397 / 398 | 2 / 2 | 2 / 2 | 96.92 / 93.38 | No |
| 3019 | 400 / 398 | 0 / 2 | 4 / 3 | 94.95 / 95.32 | No |
| 3037 | 398 / 400 | 2 / 0 | 2 / 2 | 98.58 / 96.68 | No |

Ten extra attempts ran across nine requests. Eight requests
returned durable packets within 100 ms, none returned late
packets, and one remained a conflict. Five extension decisions
failed the remaining-budget guard. These within-request
observations show that the guarded continuation can recover
packets, not that it caused the matched-arm differences.
Schedule 3037 met all absolute gates in the retry arm but
Capture p99 was 45.79 ms versus 40.16 ms, over the 10% guard.
No race pair passed jointly; all first ACKs passed.

**Decision:** keep the witnessed retry as a bounded recovery
component, not the baseline. Before permitting more attempts,
test acting on already-visible invalidations before journal
submission. The prior witness timings motivate that test,
but do not show it will avoid enough work. Preserve the in-lock
commit predicate and do not use future or pending evidence as
authority. No production or agent utility result.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`; rescore archived
logs with `node score.mjs .`. The runner removes its Go cache.
