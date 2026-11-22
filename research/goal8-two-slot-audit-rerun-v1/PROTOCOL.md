# Two-slot journal admission with background audits

Repeat the one-file arm from the [partition checkpoint](../goal8-journal-partitions-v1/PROTOCOL.md) on a fresh synthetic store. Use the original measured daemon and driver, not the later layout-hardening fixture. Journal admission has two slots; the separate audit queue has eight positions and the worker uses 25 ms idle pacing. Keep direct writes, one SQLite WAL journal, and the 16 MiB primary records-only checkpoint stress threshold. No explicit rewrite or production access.

Use the original pinned daemon, plugin artifact, and driver with these settings:

```sh
env -i HOME="$lab_home" PATH="$PATH" \
  EVENTFRAMED_LAB_INDEX=hnsw EVENTFRAMED_LAB_LONG_COOLDOWN=1 \
  EVENTFRAMED_LAB_CAPTURE_RECEIPT=1 EVENTFRAMED_LAB_AUDIT_DRAIN=1 \
  EVENTFRAMED_LAB_AUDIT_ARM=on EVENTFRAMED_LAB_AUDIT_PHASES=1 \
  EVENTFRAMED_LAB_JOURNAL_PARTITIONS=1 EVENTFRAMED_LAB_AUDIT_INTERVAL_MS=25 \
  EVENTFRAMED_LAB_JOURNAL_PREFILL=0 EVENTFRAMED_LAB_JOURNAL_CODEC=gzip \
  EVENTFRAMED_LAB_CHECKPOINT_MIB=16 EVENTFRAMED_LAB_CHECKPOINT_POLICY=records \
  EVENTFRAMED_LAB_RECLAIM_MIB=32 EVENTFRAMED_LAB_RECLAIM_LEASE=sham \
  EVENTFRAMED_LAB_REWRITE=none EVENTFRAMED_LAB_BURST_PROBE=0 \
  EVENTFRAMED_LAB_DURABLE_BATCH=direct \
  node "$driver" "$daemon" "$client" candidate "$(cat "$prior/daemon.sha256")" \
  fuzz-readset-fifo-eligible-advancing 80 phases-server-journal-bg-queue8-wake
```

Report per-route p99, per-rate p99, all deadline misses, and queue and execution age buckets for accepted audits, excluding warmup. Include misses in the qualification decision even if all p99s clear 100 ms. The eight-second drain deadline and the one-second audit freshness screen are separate. Audit percentiles are bucket bounds, not estimates within a bucket.

Replay the existing verifier using this rerun as the one-file arm and the archived four-file arm solely for schema and recall-parity checks. Compare latency and audit timing descriptively to the original one-file arm; this is one repeat, not an audit-on versus audit-off experiment.

```sh
prior=research/goal8-journal-partitions-v1
node research/goal8-journal-arrival-shift-v1/verify.mjs --partitioned-journal \
  "$(cat "$prior/daemon.sha256")" \
  research/goal8-two-slot-audit-rerun-v1/run.json.gz "$prior/run-4.json.gz"
```
