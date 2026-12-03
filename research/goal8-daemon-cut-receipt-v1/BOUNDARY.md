# Receipt exclusion is narrower, not weaker

A token is enrolled only by construction of the attested view for the one
experimental tenant and cutoff. It contains a runtime floor and the latest
published durable snapshot. The direct route accepts a receipt only inside
that version interval, inside the existing ingestion-history window, and
with the same decision-relevant version fields as the durable snapshot.
Evidence epoch remains attached to the original decision and is not reused
or advanced by the receipt writer.

While the cut read guard is held, a mutation that could change the fixed
nomination or its semantic dependencies must wait on the exclusive guard;
it clears the token before proceeding. Strictly later Capture inserts do
not change the fixed nomination and can commit under the original write
lock. The Capture writer advances the token after commit. The receipt then
uses the existing generation journal and synchronous insert, including its
rotation and durability checks. Fallback releases any cut guard before
attempting the stock Store check. The cut path never reads mutable snapshot
or ingestion state without the original writer's publication.

The single-cut route is restricted to the isolated embedded generation
journal. Paired archives are refused in the experimental profile because
their old coordinated backup fence has not been qualified for this route.
Journal-only rotations and native checkpoint/reopen are still exercised.
A recorded unverified Capture revokes the published authority and prevents
reenrollment in the same process. Future-only writes already in flight
cannot affect the cut even under acknowledgment ambiguity; this claim
does not cover storage corruption or unknown mutation types. The directed
refusal control injects the unverified state, not a real ambiguous I/O event.
Rearming after an ambiguous non-Capture semantic commit, downstream
feedback rejection, and external writers remain outside the measured case;
production would need independently verified durable runtime authority
before rearming after any such boundary.
