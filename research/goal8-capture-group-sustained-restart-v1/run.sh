#!/bin/sh
set -eu
soak="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$soak" rev-parse --show-toplevel)}"
scratch="$(mktemp -d /tmp/ef-capture-soak.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-capture-group-paired-load-v1
export soak
git -C "$repo" archive -o "$scratch/base.tar" 21ee3331247e270fbe164eb8f4e2b8392b5c44ee "$base/run.sh" "$base/overlay.mjs" "$base/cuts.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$soak/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
test "$(rg -c '^CAPTURE_SOAK ' "$out/race.txt")" -eq 4
