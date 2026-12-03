# Publication linearizes decisions, not receipt emission

The publication names exactly one leased native view, an immutable graph,
and the corresponding committed decision snapshot. The reader checks view
identity and retirement after its scan; it cannot reuse a graph or epoch
belonging to an older view. Ordinary graph and snapshot reads remain the
fallback. The receipt still validates custody before a reply; a concurrent
write after decision binding may make the reader retry. Future-only Captures
can advance the decision epoch without changing the pinned historical rows.

Cold enrollment checks the native stored runtime snapshot against memory
before publishing. Unknown source commits revoke both direct authorities;
the special reader fails closed until reopen. The directed ambiguity test
withholds the success of a real single-row native transaction before the
Store updates its in-memory snapshot. It verifies the committed row and
advanced runtime after reopen. That is a dropped acknowledgment test, not
an injected disk error, group-commit fault, or power-loss simulation.

Only the sidecar receipt path is crossed as an independent serving factor.
The policy, lease, cutoff, existing retry rules, and durable receipt commit
remain unchanged. The compound path is scoped to the one experimental
tenant/cutoff, not a claim of multi-cut or external-writer qualification.
Paired archive publication remains out of scope for either opt-in route.
