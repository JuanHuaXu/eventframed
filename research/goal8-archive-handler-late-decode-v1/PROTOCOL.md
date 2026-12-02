# Exact late decode through the loaded archive handlers

Replay the same two waves, staged recovery from the 104-receipt cut,
and resumed 40 Capture/s plus 100 Recall/s. Both arms use idle/exact
audits before the cut and the same bounded/as-of audit policy after it.
Compare eager/late/late/eager in ordinary and race-instrumented builds.

Rank with unchanged native scores, ID tie-breaks, and the same pinned
cutoff before hydrating winners from frozen or archived shards. Trust
only a full native inventory whose IDs match the pinned, verified
ready rows. The mutable shard and any unproved inventory use eager
decode. Preserve raw payload, order, original scores and cutoff
equality. Directed parity checks use historical and live cutoffs at
small and full K, exercise actual archive adoption, check an invalid
inventory witness, and force a tied native score. Request and journal
contracts, retries, queue capacity, and startup are unchanged.

Screen the candidate only if both ordinary pairs lose no timely
Capture or Recall offers, do not worsen timely audit yield, keep
first ACK and packet p99 within 10% of paired control, and show
reduced application hydration. Inspect race serving separately,
including refused offers in the denominator. This is a component
test, not a deployment or latency guarantee.
