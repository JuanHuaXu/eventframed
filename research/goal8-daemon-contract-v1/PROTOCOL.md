# Configured daemon contract qualification

Build the repository's daemon and copied backend in an isolated
directory. Start fresh processes on a private Unix socket with local
hash embeddings, a synthetic corpus, a native rank-delta file, and
background fuzz enabled with a fixture certainty threshold of 0.8
and the default 30-second tick. Use the real Capture, Recall, readiness,
backup and compact HTTP routes. The lab Store adapter binds the
experimental receipt journal, fixed-period compactor and optional
staged serial backup. The shipped daemon does not expose that backup
format. No production or running OpenClaw instance, external network endpoint,
or provider credential participates.

Run IDs 208593690 and 1469792172 use the same 24-second, four-block
mixed arrival schedule with reversed arm order. Both IDs are even,
so this is a repeated schedule, not independent workload generation.
Offer 40 Captures/s through the real turn route, 100 Recalls/s and
12 historical audit reads/s through the real Recall route, and
40 rotations. Run no backup, interleaving, and staged serial with
the same configuration otherwise. Each backup arm receives the
same 24 in-wave backup offers. Measure from scheduled offer,
including launch jitter. Report actual background-fuzz enqueues,
completions and drops separately from historical audit reads.

Outside the timed waves, force a simultaneous defensive admission
check on the one-slot backup lane. During Recall reject access to a
deliberately late event and require durable journal IDs. After each
wave record a future Capture, kill and reap the daemon, and time
RPC readiness and the first fresh durable Capture after restarting
on the same state. Replay all acknowledged Captures through HTTP
and require exact duplicates. Restore each accepted paired archive
offline after reaping the second owner. Verify the recorded corpus
snapshot and journal authority, exact archived event and journal
records against live records, inclusion of acknowledgments preceding
the backup call, and exclusion of operations offered after its
completion. Overlapping writes are not assigned by timestamps alone.

Keep the 100 ms Capture/Recall and 20 ms historical audit deadlines
and 5% Capture/Recall p99 guards against both serving controls.
Require 24 verified candidate pairs sealed within 1.5 seconds
and the refusal control. Compare process restart to the absolute
and relative guards separately. Retain all original offer denominators
including failures. These are local configured runs, not host
power-loss or production OpenClaw qualification.
