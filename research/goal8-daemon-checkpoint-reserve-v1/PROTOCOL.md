# Checkpoint and audit reserve interaction

Cross the existing 18.250 s native publication and the
seven-plus-one audit reserve, with observe-only/FIFO as the
baseline. Use ready-only cap-four Capture grouping, exact
availability-first Flat retrieval, 960 prefilled records,
40 Capture/s, 100 live Recall/s and 12 historical reads/s.
Do not change snapshot validation, durability, worker credit
or foreground timing. Test aligned and shifted clocks in
separate, serial matrices. Each matrix uses two new fixed
seeds and reverses the arm order on the second. The same
offers and corpus are used for every arm within a pair.

Require checkpoint request completion within 100 ms of its
original offer and restart to the first fresh durable Capture
within 100 ms. Report observed/published runtime cut in each
arm, and require equality for promotion. For the combined arm
against its no-change baseline, require the earlier reserve's
existing one-second gains: 25% total, 25 additional earlier
jobs, and at least 95% ordinary-cohort retention. Require no
additional foreground misses and p99 within 5% in each lane.
Keep 100 ms Capture/Recall and 20 ms historical absolute
limits. Present simple effects and difference of effects
for publication and reserve on both clocks, including startup,
historical misses and timely audits. Do not infer the combined
effect by adding earlier component results.

Retain exact Capture receipts, returned journal proof, the
interrupted checkpoint recovery control, before/after cutoff
and retirement checks and native oracle parity. Report one-second
completions per nomination and actual dispatches; equal starts
are not necessarily equal compute. Do not promote unless the
full gates pass both seeds on both clocks. No production access.
