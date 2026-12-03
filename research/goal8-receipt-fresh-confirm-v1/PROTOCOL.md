# Untouched-seed replay with receipt phase traces

Freeze two new synthetic fixture seeds, 807317 and 964657, before
evaluation. Keep six-second steady and clustered handler waves,
40 Capture/s, 100 Recall/s, 12 audits/s, three rotations, and six
paired backup offers unchanged. Compare current no-backup, timed
single-sidecar, final-only generation and both-off-lock generation.
Do not tune admission, journal, ranking, or restore. Include one
clustered race subset and all prior directed crash controls.

Keep absolute and 5% relative serving gates and all admitted or
refused backup offers. For Recall, record the handler queue and
corpus fence wait, successor-durability wait, and generation mutex,
SQLite Exec and witness spans. SQLite Exec includes insert and
commit, not an isolated fsync. After dispatch, compute the shares
for the measured traces at request level: percentiles of separate
spans are not additive, and tail co-occurrence is not causal proof.
Show the number of requests carrying each phase; one initial
handoff can affect multiple requests. Trace all four arms and
verify the nested phase ordering and scope.

Confirmation is directional if rank varies across seeds/shapes;
full promotion still requires every unchanged joint gate, plus
production readiness tests outside this screen.
