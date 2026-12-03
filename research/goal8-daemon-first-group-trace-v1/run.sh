#!/bin/sh
set -eu
groupStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$groupStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export groupStudy
scratch="$(mktemp -d /tmp/ef-daemon-first-group.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-native-checkpoint-v1
git -C "$repo" archive -o "$scratch/base.tar" 338c8fb9 "$base/run.sh" "$base/overlay.mjs" "$base/checkpoint_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$groupStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
