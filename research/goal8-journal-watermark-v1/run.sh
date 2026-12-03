#!/bin/sh
set -eu
water="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$water" rev-parse --show-toplevel)}"
replay_ref="${EVENTFRAMED_JOURNAL_REPLAY_REF:-$(git -C "$repo" rev-parse HEAD)}"
export EVENTFRAMED_JOURNAL_REPLAY_REF="$replay_ref"
scratch="$(mktemp -d /tmp/ef-journal-water.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-compaction-paired-load-v1
export water
git -C "$repo" archive -o "$scratch/base.tar" "$replay_ref" \
 "$base/run.sh" "$base/overlay.mjs" "$base/load.go.txt" "$base/shape.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$water/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
