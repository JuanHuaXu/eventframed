#!/bin/sh
set -eu
traceStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$traceStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export traceStudy
scratch="$(mktemp -d /tmp/ef-daemon-slot-trace.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-journal-slots-v1
git -C "$repo" archive -o "$scratch/base.tar" 76c19f71 "$base/run.sh" "$base/overlay.mjs" "$base/slots.go.txt" "$base/slots_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$traceStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
