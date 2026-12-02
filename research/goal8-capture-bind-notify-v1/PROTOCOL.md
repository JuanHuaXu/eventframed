# Exact binding notification under resumed load

Use the two-wave staged recovery fixture with background audits, a
one-slot seal pipeline and exact view witnesses in both arms. Use the
same selectable single-publisher gate in both arms. Compare blocking
post-lock reuse to exact binding notification in control/notify/notify/
control order in ordinary and race builds. Each wave offers 96 Captures
at 40/s and 400 Recalls at 100/s; 25% of Recall cutoffs are live.

Only an exact fresh durable receipt can register. At most eight unique
receipts have one waiter each. When a route binds, signal exact matches
under the router lock. A woken request rechecks the installed route
before returning; if another route displaced the witness it takes the
direct publication path. No delay to accumulate a batch. Duplicate,
placement and other non-Capture publications keep the blocking path.
Exhausted registrations use direct admission. Cancellation and admission
stop must not issue an acknowledgment based on an invalid witness.

Score early notification hits, timed Capture and Recall, accepted audit
counts and completion age, retirement, replay, image count, restart,
and publish/reclaim timing. Distinguish notification hits from delayed
post-lock reuse. Keep the current baseline unless the repeated serving
gate passes without loss of correctness, recovery or audit completion.
