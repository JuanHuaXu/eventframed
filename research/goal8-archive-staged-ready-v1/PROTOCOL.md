# One-slot readiness and an offline Recall membership oracle

Repeat the same post-commit SIGKILL fixture with 104 durable receipts,
then 160 Captures at 40/s, 400 native vector Recalls at 100/s and 50
audits. Both arms use batch, prepared spare, cutoff pruning, the same
20-path footprint and full startup verification of authoritative rows.
Alternate eager/staged/staged/eager in ordinary and race builds.

Eager recovery recreates both retired source paths before ready.
Staged recovery recreates one and keeps the second durably retiring,
out of both search routes and write admission. Give the first fresh
Capture a chance to finish, then have the same background worker
finish the second retirement. Assert topology at readiness, completion
of deferred cleanup, original-offer deadlines and clean checked reopen.
The ACK and wake ordering is explicit in the harness; it does not
implement a production no-traffic fallback.

In both arms, cache availability only from a verified recovered row or
a newly acknowledged input. Serving still checks the pinned manifest
and cutoff, and native duplicates or wrong-generation hits fail closed.
Capture the returned identity set and immutable pinned receipt metadata.
After the wave, independently decode original durable payloads and
verify eligibility, completeness and cutoff for every completed
search. Time the oracle separately; do not disable it. Do not infer
causality from comparing the earlier integrated-oracle design with
this common new Recall path.

Measure exit at child reap through checked-ready and first fresh ACK,
plus both waves' acceptance, tail latency, audit completions, cleanup
time and retained rows. This remains a storage harness, not a new
daemon exec, full service Recall, production or power-loss qualification.
