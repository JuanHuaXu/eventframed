#!/usr/bin/env bash
set -euo pipefail

fixture=$1
client=$2
out=$3
test "$(shasum -a 256 "$client/client.js" | cut -d ' ' -f1)" = \
  fc88af9cb3623856840bff27729e20f867698c994a22870875dacb10bc1e1df8
mkdir "$out/home"
sha=$(shasum -a 256 "$fixture/eventframed" | cut -d ' ' -f1)
for probe in 0 1; do
  env -i HOME="$out/home" PATH="$PATH" \
    EVENTFRAMED_LAB_INDEX=hnsw EVENTFRAMED_LAB_LONG_COOLDOWN=1 \
    EVENTFRAMED_LAB_CAPTURE_RECEIPT=1 EVENTFRAMED_LAB_AUDIT_DRAIN=1 \
    EVENTFRAMED_LAB_AUDIT_ARM=on EVENTFRAMED_LAB_AUDIT_PHASES=1 \
    EVENTFRAMED_LAB_JOURNAL_PARTITIONS=1 EVENTFRAMED_LAB_AUDIT_INTERVAL_MS=25 \
    EVENTFRAMED_LAB_JOURNAL_PREFILL=0 EVENTFRAMED_LAB_JOURNAL_CODEC=gzip \
    EVENTFRAMED_LAB_CHECKPOINT_MIB=16 EVENTFRAMED_LAB_CHECKPOINT_POLICY=records \
    EVENTFRAMED_LAB_RECLAIM_MIB=32 EVENTFRAMED_LAB_RECLAIM_LEASE=sham \
    EVENTFRAMED_LAB_REWRITE=none EVENTFRAMED_LAB_BURST_PROBE="$probe" \
    EVENTFRAMED_LAB_DURABLE_BATCH=direct node "$fixture/driver.mjs" \
    "$fixture/eventframed" "$client" candidate "$sha" \
    fuzz-readset-fifo-eligible-advancing 80 phases-server-journal-bg-queue8-wake \
    > "$out/probe-$probe.json"
  gzip -n -k "$out/probe-$probe.json"
done
