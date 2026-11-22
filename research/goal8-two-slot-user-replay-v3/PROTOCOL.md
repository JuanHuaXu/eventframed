# Two-slot journal admission with live audits: fresh checkpoint replay

Repeat the [v2 replay](../goal8-two-slot-user-replay-v2/PROTOCOL.md) with a
fresh daemon process and synthetic store. Use its pinned daemon, client
entry point and driver hashes, plus the same 180-second workload and
environment. No production or provider access; the client uses a Unix
socket and local hash embeddings. The two journal slots and the eight
audit queue positions are separate limits.

Use the `ae1b22ae` verifier and archived four-file arm specified in the
[partition protocol](../goal8-journal-partitions-v1/PROTOCOL.md). The four-file
trace checks recall parity; it is not a latency control. Report p99 and
all serving offers over 100 ms, including checkpoint overlap. Report
admission-to-completion audit age with queue wait included, distinguishing
accepted jobs, deduplicated nominations, and capacity drops. Report only
the histogram bounds available at the checkpoint. One fresh replay is
not a causal estimate of audit overhead or a production qualification.
