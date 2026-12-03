#!/bin/sh
set -eu
deltaStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$deltaStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export deltaStudy
scratch="$(mktemp -d /tmp/ef-daemon-delta-index.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-first-group-trace-v1
git -C "$repo" archive -o "$scratch/base.tar" 55ffeea0 "$base/run.sh" "$base/overlay.mjs" "$base/probe.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$deltaStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
