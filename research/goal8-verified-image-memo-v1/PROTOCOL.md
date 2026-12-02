# Goal 8: Same-open-image verification memo

Control: the published warm research policy at `3f4905d7`, reconstructed
against EventFramed `86bc7d25` and libravdb `v1.6.13`. Both arms use the
same pristine handoff and four-way at-cap compaction.

Candidate: memoize only successful full reads in the view builder, keyed by
the open image handle and exact row ID and digest. A changed expected digest
or absent digest fails closed. A new handle, a missing entry, or overflow
requires a full read. Retire entries when an image closes. Preserve the
independent restart, placement, and reclaim checks. This assumes the lab
owner's sealed images are immutable while open; it does not defend against
out-of-band image mutation or attest durability.

Run ordinary ABBA and one race-instrumented pair, each with 96 scheduled
Captures at 40/sec and 400 Recalls at 100/sec under the published fixture.
Targets: all 96 captures acknowledged within 100 ms, at least 396 timely
correct recalls, and at most eight catch-up images. Verify every accepted
write retires and replays idempotently and every successful Recall is exact.
Report restart timings as measured; this fixture is too small to establish
restart non-inferiority or a production latency distribution. Sum per-phase
samples over the same 2475 ms load window. This is duration across observed
steps, not an estimate of critical path or throughput independent of work
completed.

The pilot had no emitted cache counters in the parent trace. The same
comparison was repeated with only the child counter trace forwarded to
verify both full checks and memo hits. No thresholds or candidate behavior
were changed after reading the pilot. No production runtime is changed.

Run with `bash research/goal8-verified-image-memo-v1/run.sh /existing/output`.
The runner uses cached dependencies and a temporary Go build directory.
