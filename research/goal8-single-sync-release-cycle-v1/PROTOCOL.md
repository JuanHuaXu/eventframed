# Does one-sync finalization actually free append slots sooner?

Compare the existing two-sync checkpoint with the private eight-row one-sync
candidate. Repeat the same staged SIGKILL restart, 96 then 160 Captures at 40/s,
400 Recalls at 100/s per wave, and background audits. Alternate
control/candidate/candidate/control in both ordinary and race builds.
Enable identical same-clock probes in all recovering children, and keep the
initial child and restart policies unchanged. Keep all inherited crash,
failure, parity, occupation, audit and replay checks.

Join each durable retirement marker to its containing placement step.
Report the worker's beginning-of-seal to first marker for completed
eight-row batches (one sample per marker). Partition this path into seal,
publication, prefetch, reclaim and explicit residual time. Separately
report original-offer capacity experience: full check to first marker,
with no-marker refusals censored; wake to next check; and time of
receipt-ready relative to deadline using conservative transport bounds.
Include all offers in serving counts. Report counts and cohort medians per
arm; neither different batch compositions nor reused markers warrant
independent-sample or causal claims. If no eight-row batch forms, do not
impute a zero-time release cycle.

The scorer may not read future phases to change admission or policy; this
is retrospective timing attribution. No promotion unless the full serving,
restart and correctness gates support it. Do not alter production or
durability policy based on component results.
