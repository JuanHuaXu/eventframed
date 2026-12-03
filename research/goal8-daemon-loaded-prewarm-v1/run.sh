#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-loaded-prewarm.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-charged-prewarm-v1
git -C "$repo" archive -o "$scratch/base.tar" 06744596 "$base/run.sh" "$base/overlay.mjs" "$base/prewarm.go.txt" "$base/prewarm_client.go.txt" "$base/prewarm_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_LOADED_PREWARM_STUDY="$study"
node "$study/overlay.mjs" "$scratch/$base"
if [ "${3:-}" = "race-control" ]; then
 sh "$scratch/$base/run.sh" "$out" "$repo" race-control
 exit 0
fi
sh "$scratch/$base/run.sh" "$out" "$repo"
node "$study/score.mjs" "$out" > "$out/summary.json"
