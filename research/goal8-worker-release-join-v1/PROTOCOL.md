# Match placement-worker time to each Capture capacity wait

Keep the rank-before-hydration, cutoff pruning, startup and placement policies
unchanged. Reuse the prior full-backlog test: a staged restart after SIGKILL,
96 and 160 Capture offers at 40/s, 400 Recall offers at 100/s per wave,
background audits, and an ordinary and race-instrumented build. Alternate
control/trace/trace/control in each build. No production or network access.

In traced replacement children only, buffer placement phases and the
batch-reclaim owner queue/hold, native delete and marker commit. Record all
on the same process-local monotonic clock as the Capture and retirement
probes. Join each initially-full Capture's first full check to the first
physical release marker before admission ends. If no marker occurs, report
the observed interval separately as censored.

Partition elapsed time by placement phase, leaving uncovered time explicit.
Report nested batch spans separately so they are not added to their enclosing
phases. Use the same clock to test whether batch-owner holds overlap the
post-wakeup check. A marker may belong to another request or batch, and
overlap does not estimate how much faster a different design would serve.
Keep timely, late-acknowledged and busy cohorts separate. Reconcile every
release marker and fresh offer, and retain the inherited serving, replay,
capacity, crash and audit checks. This is an attribution run, not a
promotion run.
