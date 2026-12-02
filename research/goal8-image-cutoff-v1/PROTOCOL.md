# Verified immutable-image cutoff

Keep the live-eight policy in both arms, with fixed capacity, staged
startup, required compaction and identical Recall probes. Compare
control/prune/prune/control in ordinary and race builds at 40
Captures/s and 100 Recalls/s with mixed cutoffs and audits. No
production access.

Only skip a Flat immutable image when the installed view proves
that its native row count equals the distinct verified manifest
membership and every member has a verified availability time.
Use the minimum of those times. Equality is eligible. Unknown or
incomplete membership falls back to search. Do not skip the base
or append store. Memo proof is tied to the exact open image handle
and is discarded at retirement and restart.

Test exact ranking, equal-time availability, ties, immutable
replacement and incomplete membership. Compare per-cohort p99,
frozen-search time, skipped images, valid timely Recall, fresh
Capture, restart, capacity, receipt replay and audits. The cost of
constructing the proof is part of the candidate. Do not promote
on partial gates.
