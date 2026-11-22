# Two-slot journal admission: audits-on checkpoint repeat

Repeat the [v3 checkpoint](../goal8-two-slot-user-replay-v3/PROTOCOL.md)
with a fresh process and store. Use the exact
[v2 artifact pins](../goal8-two-slot-user-replay-v2/PROTOCOL.md) and
[pinned invocation](../goal8-two-slot-audit-rerun-v1/PROTOCOL.md).
Use a separate temporary HOME, synthetic data, local hash embeddings,
and a Unix socket. Do not use a provider or touch production.

Report scheduled-offer-to-response latency per route and rate, p99 and
all responses over 100 ms. Apply the original freshness screen to
accepted audit jobs; record outcome counts and the observed age buckets
from admission through successful completion, with queue wait and worker
execution reported separately. Do not interpolate within buckets or
count deduplicated nominations as completed jobs.

Verify with the archived `ae1b22ae` verifier and four-file parity arm.
Compare descriptively with v3; this is a repeat, not an audits-on/off
estimate or a production qualification.
