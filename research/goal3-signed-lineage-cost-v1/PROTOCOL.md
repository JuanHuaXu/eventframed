# Measure local authentication cost for preflight lineage

Build a lab-only Ed25519 manifest containing only offer IDs and
canonical source IDs, not outcome labels. Bind it to tenant,
cohort, active registry fingerprint, issue time, and expiry.
Decode a maximum of 128 canonical sorted entries and publish a
read-only snapshot after signature verification. On each lookup
check the expected scope and time again. Unknown IDs, expired
or foreign snapshots and altered signatures fail closed.
Canonical IDs are issuer claims; neither valid signatures nor
distinct IDs establish independence or prove correctness.

Benchmark opening a signed 96-offer manifest, warm checked lookup
and new per-offer signed descriptors. Compare with the pinned Go
outcome verifier's cold and cached timings. Measure publication
and lookup separately, with allocations and three repeated runs.
Amortize publication only over offers referencing that exact
manifest. No source API, network, storage, serving or deployment
is included. No change to existing attestation or authority.
