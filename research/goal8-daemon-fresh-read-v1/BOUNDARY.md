# Binding and durable emission are separate

The experiment keeps three separate objects: detached nomination bytes,
the snapshot taken before native search, and the snapshot used by Recall to
score and seed audits. A hit decodes the bytes outside the store read fence.
Under the fence it checks the original witness against the current snapshot
and ingestion motion, then binds that current snapshot and matching graph.
If proof fails, it searches again; an unprovable result after search goes
through the existing stale-snapshot retry. The receipt still validates the
decision snapshot before replying. No store write is acknowledged earlier.

The cache lookup releases its own mutex before entering the store fence.
Retention and Capture invalidation acquire the store fence before the cache
mutex. The graph clone can leave the fence when derived from the published
immutable graph view. The cache stores no graph and never uses the search
witness's epoch to make a decision.

The post-reopen probe uses a nonempty top-20 historical nomination, then
commits another Capture strictly beyond the cutoff. It checks both an
actual cache hit and exact agreement with the committed epoch while keeping
the nomination byte-identical. Reopen, backfill, and retirement are tested;
candidate-specific concurrent fault injection of ambiguous native writes
and arbitrary full-packet state parity are not covered. This is not a
proof against future data leakage from outside the pinned embedded store.
