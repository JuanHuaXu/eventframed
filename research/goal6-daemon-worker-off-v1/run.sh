#!/bin/sh
set -eu
offStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$offStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export offStudy
scratch="$(mktemp -d /tmp/ef-daemon-worker-off.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal6-daemon-audit-wake-v1
git -C "$repo" archive -o "$scratch/base.tar" b4a4b5b6 "$base/run.sh" "$base/overlay.mjs" "$base/wake.go.txt" "$base/wake_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$offStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
