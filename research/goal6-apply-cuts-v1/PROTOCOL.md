# Application process cuts and shifted audit arrivals

Use the ready-eight application overlay, with a test-only marker after
staging and before commit, after commit and before publication/return,
or after the caller receives all results. In a child process use both
one and eight ordered outcomes with mixed labels. The parent must
observe the requested marker and confirm SIGKILL, then reopen without
graceful close. For the staged cut require no durable application and
a fresh retry; after either committed cut require the whole group and
duplicate-only replay. Compare recovered snapshot, primary/parent
posterior, and residuals with stock serial application. These are
application-store process cuts, not power-loss or booking/application
cross-store handoff tests.

At 40 Captures/s and 100 Recalls/s, the previous mixed-session workload,
compare stock serial versus ready-eight at four audit arrival schedules:
synchronous bursts (phase 0), bursts shifted by 5 or 13 ms relative
to the same foreground start, and each eight-offer burst spread over
seven 1 ms intervals. The next burst begins 80 ms after the last burst
began in all schedules. Each signed outcome remains unavailable until
3 ms after its own offer. Keep all queue and width caps and the ready-only
rule. Reverse arm ordering across schedules. Both builds run all four
pairs; there is one pair per schedule, not a repeated population estimate.

Keep the prior gates: all 40 Captures and at least 99/100 Recalls within
100 ms and all 96 terminal audits within 20 ms, and no more than +3 ms
paired p95 of admitted Capture and Recall relative to serial.
Record actual group size, writer wait/hold, cutoff, and reopen and
replay accounting. Include refusals and stale responses as misses.
No production or external provider calls.
