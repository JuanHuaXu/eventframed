# Two-slot journal admission, audits-on checkpoint replay

Use the frozen HNSW fixture from the [previous replay](../goal8-two-slot-user-replay-v1/PROTOCOL.md)
and the exact environment and CLI from the [pinned workload](../goal8-two-slot-audit-rerun-v1/PROTOCOL.md).
This is a new process and store with the same offer schedule and workload seed.
One SQLite WAL journal is shared by two admission slots. Background audits
have a separate eight-position queue and 25 ms worker pacing. Primary
checkpoint stress stays at 16 MiB. The client uses a Unix socket with
synthetic data and hash embeddings; no provider or production is involved.

Verify daemon, driver and client entry point against these SHA-256 pins
before running:

| Artifact | SHA-256 |
| --- | --- |
| Daemon | `072a44d8e92ef4f9c71c5d8786787b75211ffaa9f9b3599f2366484b56d7074a` |
| Driver | `75772436c21b3248c3e1d734fb5f36b157b0c71d3d5b441cd75c249f02002f1f` |
| `client.js` | `fc88af9cb3623856840bff27729e20f867698c994a22870875dacb10bc1e1df8` |

Use `ae1b22ae`'s verifier and four-file trace, as in the previous replay.
The archival arm is only used for recall parity, not to estimate audit
overhead. Apply the serving screen to every scheduled offer, not only
p99. Subtract pre-load counters before accounting for accepted audits.
Measure successful completion from admission and report the observed
histogram buckets, not interpolated quantiles. Completion-time accounting
is separate from how long the poller waits to observe the queue drained.
