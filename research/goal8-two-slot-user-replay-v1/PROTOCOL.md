# Fresh audits-on repeat of two-slot journal admission

Replay the [pinned two-slot workload](../goal8-two-slot-audit-rerun-v1/PROTOCOL.md):
one SQLite WAL journal, HNSW, two journal admission slots, a separate
eight-position audit queue, 25 ms worker pacing, and a 16 MiB primary
checkpoint stress threshold. Use a fresh temporary store over a Unix
socket, synthetic events and local hash embeddings. No production or
provider access. This is a replay of the pinned HNSW fixture, not a
benchmark of newer Flat-index or paced-repeat candidates.

Use the daemon, driver and client-entry SHA-256 pins from the
[independent timing run](../goal8-two-slot-audit-followup-v1/PROTOCOL.md).
Measure the 21,600 scheduled requests over 180 seconds of active
arrivals. Count requests finishing over 100 ms separately from refused
requests. Report checkpoint overlap as timing evidence, not proof of
cause. Count accepted audit jobs only after subtracting warmup, with
queue wait, worker execution, and admission-to-completion age kept
separate. Report bounds from the recorded buckets, not interpolated
percentiles.

Verify against the archived four-journal trace for recall parity only.
It is not a control for audit overhead. Compare the new timing
descriptively to the older same-configuration audits-on runs.

```sh
git show ae1b22ae:research/goal8-journal-arrival-shift-v1/verify.mjs > "$tmp/verify.mjs"
git show ae1b22ae:research/goal8-journal-partitions-v1/run-4.json.gz > "$tmp/run-4.json.gz"
node "$tmp/verify.mjs" --partitioned-journal \
  072a44d8e92ef4f9c71c5d8786787b75211ffaa9f9b3599f2366484b56d7074a \
  research/goal8-two-slot-user-replay-v1/run.json.gz "$tmp/run-4.json.gz"
```
