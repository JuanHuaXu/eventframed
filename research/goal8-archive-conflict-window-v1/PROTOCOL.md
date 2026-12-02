# Locate live snapshot invalidation with the startup rescue held fixed

Use four startup workers and verified availability reuse, fixed
three fresh pins, late decode, shared queues and bounded/as-of
audits after the same 104-receipt process cut. Replay 160 Captures
at 40/s and 400 Recalls at 100/s. Two repeats each of 25% and 50%
live, mirrored 25/50/50/25, in ordinary and race builds.

For each stale journal attempt, attest the first relevant append
after the actual pin under the owner mutex. Classify when it became
visible relative to journal entry and owner-lock acquisition:
before submission, during encoding/between entry and lock request,
or while queued for the lock. Count all witnessed stale attempts
and distinguish a successful retry from a terminal conflict.
Measure serialized owner-lock wait separately from the invalidation
position. Do not infer which holder caused an individual wait.

Use monotonic timestamps within each child, and store only relative
durations, counts and synthetic trace fields. Check that witnesses
are complete and that the same counts reconcile with actual fences.
Check explicit classifier boundaries. No change to admission,
retry, cutoff or durability. Report original-offer and first-ACK
results; this is a diagnostic, not a baseline promotion trial.
