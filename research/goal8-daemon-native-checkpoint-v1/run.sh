#!/bin/sh
set -eu
checkpointStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$checkpointStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export checkpointStudy
scratch="$(mktemp -d /tmp/ef-daemon-native-checkpoint.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-restart-trace-v1
git -C "$repo" archive -o "$scratch/base.tar" 86ee240c "$base/run.sh" "$base/overlay.mjs" "$base/boot.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$checkpointStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
