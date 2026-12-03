#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-daemon-capture-dwell.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-capture-hold-v1
git -C "$repo" archive -o "$scratch/base.tar" 0b3e5d2b "$base/run.sh" "$base/overlay.mjs" "$base/phases.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_CAPTURE_DWELL_STUDY="$study"
node "$study/overlay.mjs" "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
