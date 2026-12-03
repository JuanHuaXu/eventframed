# Signed snapshots make local preflight provenance cheap when reused

The isolated Go race build passed the manifest scope, expiry,
tampering, request identity and immutable input tests. The pinned
outcome verifier's key rotation and revocation test also passed.
Everything used fixture keys. No source call or serving path ran.

| Operation | Median of three local Go runs | Allocations |
| --- | ---: | ---: |
| Verify and materialize a signed 96-offer manifest | 27.17 microseconds | 1 |
| Verify one self-contained signed descriptor | 25.74 microseconds | 0 |
| Scope/time-checked lookup in the open manifest | 7.77 nanoseconds | 0 |
| Pinned outcome verifier, cold | 28.07 microseconds | 55 |
| Pinned outcome verifier, cached signature | 1.98 microseconds | 53 |

The manifest opens once for 3,200 B allocated. Charging that
once per exact snapshot gives about .291 microseconds per offer
at 96 lookups, .857 at 32, and 1.95 at 14. The local break-even
against point-descriptor verification is two lookups. It is
fourteen against cached outcome-verifier CPU as a cost reference,
not as a replacement: a lineage lookup never verifies the
outcome or establishes that distinct sources are independent.

**Decision:** keep the prefetched manifest as a credible local
preflight implementation, not a baseline or authorization
change. A caller must bind the expected scope to an enrolled
issuer and enforce current trust separately. Signing, fetching,
refresh, storage, actual scope reuse, lineage coverage and
serving contention are still unmeasured. Do not extrapolate the
warm CPU cost to a promised resolver price.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` and
`node score.mjs EXISTING_OUTPUT_DIRECTORY/bench.txt`.
Both logs and the derived scoring are archived.
