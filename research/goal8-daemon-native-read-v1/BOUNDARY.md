# Native memory lease, visible rows, and decision authority

The store takes its write/read and event/read fences before constructing a
view for one exact tenant and cutoff. That binds a native immutable root to
detached, verified storage payloads. The serving path uses the original
native Flat scan, public score normalization and top-k ordering. Durable
cutoff-visible writes retire the view; writes strictly beyond its cutoff
do not. A mismatched cutoff or unprovable row uses the ordinary search.

A lease protects bytes, not visibility. The scan borrows the root outside
the store fences, and the read fence then validates the same live view and
binds current graph and decision state. Recall still catches stale receipts
at the existing durable boundary. No claim of freshness at emission is
made for writes after decision binding. Maintenance that vacuums the corpus
invalidates the slot; journal-only rotation does not change eligible rows.

One slot includes an invalidated root still held by a reader. A new view
cannot replace it until that reader drains; normal search remains available.
Byte limits account for native record footprints and serialized payloads,
not allocator slack, heap metadata, or incremental retained RSS. At the
configured cap repeated admission failures may cause repeated build work;
a rollout would need a bounded admission cooldown and a broader workload
test. This lab does not cover external corpus writers, arbitrary cutoffs or
account isolation beyond the existing single-store tenant check.
