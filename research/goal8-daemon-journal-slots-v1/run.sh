#!/bin/sh
set -eu
slotStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$slotStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export slotStudy
scratch="$(mktemp -d /tmp/ef-daemon-journal-slots.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-graph-pair-v1
git -C "$repo" archive -o "$scratch/base.tar" a064eaae "$base/run.sh" "$base/overlay.mjs" "$base/pair.go.txt" "$base/pair_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$slotStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
