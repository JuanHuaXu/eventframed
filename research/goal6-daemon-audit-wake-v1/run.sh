#!/bin/sh
set -eu
wakeStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$wakeStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export wakeStudy
scratch="$(mktemp -d /tmp/ef-daemon-wake.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal6-audit-cutoff-v1
git -C "$repo" archive -o "$scratch/base.tar" 25974ec9 "$base/run.sh" "$base/overlay.mjs" "$base/cutoff_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$wakeStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
