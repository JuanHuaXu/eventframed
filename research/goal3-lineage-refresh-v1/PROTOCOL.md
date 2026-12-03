# File-backed provenance refresh and booking fences

Keep the signed 96-entry format. The lab producer signs and
atomically replaces one file. The reader caps bytes, authenticates
scope/time with a pinned issuer, and copies into an immutable
view before publication. Within one scope, publication must
strictly advance signed issue time. A lookup ticket is advisory
until the booking step verifies that its exact view is current
under the same lock as publication, the root still matches, and
the time and capacity checks still pass. Repeat roots cannot
be booked twice within the process, including across refresh.

Verify stale-ticket rejection, authenticated rollback refusal,
expiration, duplicate suppression, and publication/lookup under
race instrumentation. Measure local signing, file replacement,
bounded read and verification, and warm ticket issuance. Compare
reader-only and producer-plus-reader amortization at 1, 8, 32
and 96 uses. File replacement is atomic for readers but not
synced; process restart, cross-process spending, network delivery,
durable booking, and correctness of lineage claims are outside
this lab. No production runtime, key, or configuration is used.
