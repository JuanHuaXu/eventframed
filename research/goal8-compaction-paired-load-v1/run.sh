#!/bin/sh
set -eu
partload="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$partload" rev-parse --show-toplevel)}"
scratch="$(mktemp -d /tmp/ef-compaction-load.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-direct-generation-restore-v1
prior=research/goal8-journal-generation-compaction-v1
export partload
git -C "$repo" archive -o "$scratch/base.tar" f48da8320bb9ac7a0c074a0de1c3709a56ddb808 \
 "$base/run.sh" "$base/overlay.mjs" "$base/direct.go.txt" "$base/direct_test.go.txt" "$base/restore.go.txt" "$base/restore_test.go.txt"
git -C "$repo" archive -o "$scratch/prior.tar" 81d2541f199fda79d4c667e5c61ebfb92891340d \
 "$prior/overlay.mjs" "$prior/compact.go.txt" "$prior/compact_test.go.txt" "$prior/store_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
tar -xf "$scratch/prior.tar" -C "$scratch"
compact="$scratch/$prior"
export compact
node "$partload/overlay.mjs" entry "$scratch/$base/run.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"
