# Follow-up gates

Treat the eligibility catalog as a fixture-scoped implementation.
Its synchronization and ordinal provenance assume one embedded
writer owner, an unsharded Flat collection, and the pinned
transactional Flat dependency. Do not extrapolate to sharded,
quantized, or remote collections, or to arbitrary bulk import
and migration paths.

The bounded view stores one timestamp per ordinal and a sorted
copy of those timestamps. A cold build traverses the whole
collection and sorts it; appending a newest timestamp is usually
cheap, while a backfill can shift the tail of the sorted slice.
The single Flat pass still walks the index and examines the
cutoff predicate before calculating distances. It is not an
asymptotically sublinear query mechanism.

Before a release decision, validate with independent query
templates, shifting cutoffs, more than one tenant, concurrent
backfill and compaction, and a race-instrumented run. Charge
memory under realistic retention. The initial postflight test
also exposed an arena-exhaustion outcome for a deliberately
oversized baseline query. Investigate that limit separately
from the timed small-top-K Recall path; do not make a safety
claim about every publicly permitted result depth.
