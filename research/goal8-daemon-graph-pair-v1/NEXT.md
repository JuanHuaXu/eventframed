# Keep the coherent read and isolate the remaining receipt tail

Retain the winning correctness property: one committed graph
and matching snapshot. Do not replace it with separately
published caches or read just the latest version number.
Qualify a bounded multi-tenant publication policy separately.
Each read must have one tenant's graph and its authority, and
mutations not covered by the publication protocol must still
fall back to the store. Extend directed tests to unknown
mutation types and a durable commit failure, not just a
rejected publication precondition. The current pair does not
prove coherent nomination before the graph read.

For serving, pair the current graph path with the prior
two-slot journal admission under the same schedule. The first
candidate should acquire the permit before taking the journal
stripe or the store read fence; a canceled waiter cannot
enclose either lock. Keep authoritative validation and
durable insertion in their original critical boundary.
Treat release-before-fence-wait as a separate arm if needed:
the previous trial moved waits and made late counts worse.

Add separate traced diagnostic arms and join work to the same
scheduled slots. For the surviving late Recall and historical
reads, distinguish search/nomination, writer-fence admission,
rotation travel, live-part selection, transaction, sync and
response. Keep the 20 ms historical read deadline rather than
letting improved p99 substitute for a count of late reads.
Measure restart to the first new durable Capture independently
of RPC readiness. No release promotion from a component win.
