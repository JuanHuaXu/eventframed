# Replace two separately locked observations with one coherent publication

Transfer the existing committed graph/snapshot pair from the
published-pair and coherent-read feedstock to the configured daemon
fixture. It should carry the immutable graph and the matching
snapshot as one committed observation, not independently cached
values. Update the witness only after authoritative commit; a
publication gap must fail closed at the journal gate, and unknown
stores or missing bundle coverage must use the ordinary path.
Preserve the cutoff witness and eight-slot wake for the enabled arm.

Before timing, force graph publication between the old graph and
snapshot reads and verify that the candidate cannot journal a mixed
version. Test a visible backfill and a delete/reinsert across the
read/receipt boundary, failed publication, recovery on reopen,
tenant scope and caller-mutation isolation. The test must exercise
the actual packet and journal, not only a graph accessor. A
coherent pair does not certify all nomination data or posterior
reads. Keep exact journal validation; do not replace durable
admission with a cached field comparison.

Measure pairs with the same original offer clock and with the audit
worker both off and on, checking foreground misses and nomination
coverage separately. If the read-side win survives, test the
unchanged receipt path against the existing bounded journal
admission/release-before-wait candidates. Receipt fence times
cannot be added to graph and snapshot medians to predict savings.
The two components must pass together. Prior bundled studies lost
audit coverage, and prior receipt-cap trials exposed long commit
bursts even with workers off; neither can be assumed to transfer.

Local starting points are
`refs/research/goal8-committed-graph-bundle-v1` and
`refs/research/goal8-coherent-graph-read-v1` in the research tree.
Keep the released baseline and production unchanged until
correctness, serving, restart, and freshness have independent
support.
