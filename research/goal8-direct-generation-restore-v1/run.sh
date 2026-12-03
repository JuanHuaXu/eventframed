#!/bin/sh
set -eu
direct="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$direct" rev-parse --show-toplevel)}"
scratch="$(mktemp -d /tmp/ef-direct-restore.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-capture-group-sustained-restart-v1
export direct
git -C "$repo" archive -o "$scratch/base.tar" fbad3952a6253ecc5aadabde3e268d1f79274343 "$base/run.sh" "$base/overlay.mjs" "$base/restart.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$direct/overlay.mjs" prepare "$scratch/$base/overlay.mjs" "$scratch/$base/run.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"
