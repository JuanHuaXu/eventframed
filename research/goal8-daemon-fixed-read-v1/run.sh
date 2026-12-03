#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-daemon-fixed-read.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-phase-factor-v1
git -C "$repo" archive -o "$scratch/base.tar" e2e16411 "$base/run.sh" "$base/overlay.mjs"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_FIXED_READ_STUDY="$study"
node "$study/overlay.mjs" "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
node "$study/score.mjs" "$out" > "$out/summary.json"
