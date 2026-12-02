# Capture and physical release after the Recall upgrade

Use identical rank-before-hydration, verified pruning, live eight,
post-lock reuse, and startup/compaction policy in all arms. Compare
untraced/traced/traced/untraced Capture in ordinary and race builds.
Recall tracing is common to all arms. Same eight-row full-backlog
SIGKILL restart, 96 then 160 Captures at 40/s, 400 Recalls at 100/s
per wave, mixed cutoffs and background audits. No production access.

Join the 256 fresh offers in each traced arm, excluding receipt
replays. Buffer the phase rows and slot events until shutdown.
Reuse the conservative time bounds for receipt-ready at the
writer, nested publication and admission phases, exact physical
occupancy and retirement/wakeup counts. Reconcile all retirement
markers to the old backlog and acknowledged writes, including
eight-row batches. Keep late ACKs separate from busy refusals.

Report resumed Capture and Recall deadlines, exact replay, audit
termination, and image bounds. Score the residual late ACKs by
pre/post receipt-ready timing and the largest measured spans.
No causal claims from subtracting timing spans or from small
paired differences. This is a diagnostic, not a promotion run.
