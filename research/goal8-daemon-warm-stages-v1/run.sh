#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-daemon-warm-stages.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-loaded-prewarm-v1
collector=research/goal8-daemon-pinned-fences-v1/phase.go.txt
git -C "$repo" archive -o "$scratch/base.tar" eafc88a5 "$base/run.sh" "$base/overlay.mjs" "$base/late_test.go.txt" "$collector"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_WARM_PHASE_STUDY="$study"
export EF_WARM_PHASE_COLLECTOR="$scratch/$collector"
node "$study/overlay.mjs" "$scratch/$base"
sh "$scratch/$base/run.sh" "$out" "$repo"
node "$study/score.mjs" "$out" > "$out/summary.json"
