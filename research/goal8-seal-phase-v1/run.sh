#!/bin/sh
set -eu
profile="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$profile" rev-parse --show-toplevel)}"
export profile
scratch="$(mktemp -d /tmp/ef-seal-profile.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-merge-window-loaded-v1
git -C "$repo" archive -o "$scratch/base.tar" fabc9263a1a7524e7fe60aff59016c570d9d70bd \
 "$base/run.sh" "$base/overlay.mjs" "$base/controls.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$profile/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
