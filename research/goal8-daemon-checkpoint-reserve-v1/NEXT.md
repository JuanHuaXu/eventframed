# Preserve the restart and audit components while fixing historical service

Keep the no-change, single-component, and combined arms.
Do not infer a shipping baseline from a faster durable restart
or more timely audits alone. Retain the aligned clock as the
hardest historical-read regression, alongside the shifted
clock. Classify all skipped or stale work against the original
nomination, and retain exact receipt and cutoff proofs.

The scheduled checkpoint is one fixed in-window publication.
A bounded idle-triggered policy is a separate candidate:
vary observed demand, enforce a maximum dirty age or dirty
commit budget, count a missed maintenance attempt, and retain
the restart and cut proofs. Do not let the policy infer an
idle window from the workload generator's future timestamps.

For historical service, test a read-side generation that
keeps exact cutoff evidence without holding the same event
lock throughout search. Bind the read version before
nomination, treat late backfill and retirement as intervening
mutations, and leave the durable receipt's validation in
place until a separate counterfactual justifies any change.
Compare full latency and exactness under both traffic clocks.

The pinned native Flat core already pins a vector generation,
but that alone is not a coherent read contract: the public
collection search still takes its collection lock and hydrates
result metadata from storage. An experimental immutable view
must pin matching availability and payload data as well, or
discard and retry when that generation cannot be proved.
Keep memory and retired-generation lifetime explicit.
