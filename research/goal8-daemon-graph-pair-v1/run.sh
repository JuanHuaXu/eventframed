#!/bin/sh
set -eu
pairStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$pairStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export pairStudy
scratch="$(mktemp -d /tmp/ef-daemon-graph-pair.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal6-daemon-worker-off-v1
git -C "$repo" archive -o "$scratch/base.tar" e396be30 "$base/run.sh" "$base/overlay.mjs"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$pairStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
