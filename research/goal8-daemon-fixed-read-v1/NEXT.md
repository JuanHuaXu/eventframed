# Separate cached nominations from decision state

Do not reuse the cached evidence epoch. `JournalSnapshotCompatible` permits
strictly future-available ingestion, which increments `EvidenceEpoch` even
if the historical nomination is unchanged. Bayesian audit selection and
posterior/certificate eligibility still use that epoch. Native search
parity does not authorize reuse of the old scored packet or audit behavior.

First test a locked reference: attest the cached search witness against the
current snapshot under the existing read fence, take current graph and
decision state from that same view, and emit a fresh journal. Test old/new
epoch audit selection and posterior/certificate eligibility with identical
nominations, alongside late backfill, retirement, commit ambiguity and
process death. Then check whether the read fence still dominates tail time.

For the locked reference, a cache entry holds only the serialized nomination
and its original search witness. While holding the fence, compare that
witness with the current view, bind the current decision snapshot, and use
the immutable graph from that same view. On a mismatch, follow the ordinary
search path. Recompute all Bayesian and ranking work, and validate the fresh
decision snapshot again at durable receipt insertion. A fixture should make
the same eligible rows produce different audit membership at adjacent epochs
and require parity with the fresh, not the cached, decision state.

After proving the reference semantics, test a published immutable nomination
view shared across vectors if the lock or cache misses remain costly. The current
lookup depends on query repetition; novel vectors still search and decode
under the original path. Pin availability, retirement, and immutable payloads
together, publish after durable Capture, and bound retained generations and
bytes. Keep the receipt fence until independently justified. Repeat under
both clocks and an untouched demand pattern with audits enabled.
