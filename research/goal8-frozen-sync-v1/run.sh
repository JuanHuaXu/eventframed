#!/bin/sh
set -eu
syncexp="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$syncexp" rev-parse --show-toplevel)}"
export syncexp
scratch="$(mktemp -d /tmp/ef-frozen-sync.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-seal-phase-v1
git -C "$repo" archive -o "$scratch/base.tar" 0a5fd6fe715c9220c9d51929c3207639568077d4 \
 "$base/run.sh" "$base/overlay.mjs" "$base/trace.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$syncexp/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
