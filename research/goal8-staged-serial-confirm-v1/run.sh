#!/bin/sh
set -eu
confirm="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$confirm" rev-parse --show-toplevel)}"
export confirm
scratch="$(mktemp -d /tmp/ef-serial-confirm.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-frozen-sync-v1
git -C "$repo" archive -o "$scratch/base.tar" 6e620ca6da59aa170d96928c99cf450a6fa54209 \
 "$base/run.sh" "$base/overlay.mjs" "$base/controls.go.txt" "$base/sync.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$confirm/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
