#!/bin/sh
set -eu
group="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$group" rev-parse --show-toplevel)}"
replay_ref="${EVENTFRAMED_JOURNAL_REPLAY_REF:-$(git -C "$repo" rev-parse HEAD)}"
export EVENTFRAMED_JOURNAL_REPLAY_REF="$replay_ref"
scratch="$(mktemp -d /tmp/ef-capture-group.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-receipt-sync-attribution-v1
old=research/goal8-capture-queue-v1
export group
git -C "$repo" archive -o "$scratch/base.tar" 1dde4b20fff0669b2edbf5938c3a7bb0ee7a8b16 \
 "$base/run.sh" "$base/prepare.mjs" "$base/probe.mjs"
git -C "$repo" archive -o "$scratch/old.tar" "$replay_ref" \
 "$old/research_capture_queue.go.txt" "$old/research_capture_queue_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
tar -xf "$scratch/old.tar" -C "$scratch"
oldQueue="$scratch/$old"
export oldQueue
node "$group/overlay.mjs" prepare "$scratch/$base/prepare.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
