#!/bin/sh
set -eu
heavyStudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$heavyStudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export heavyStudy
scratch="$(mktemp -d /tmp/ef-daemon-heavy-query.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-delta-index-v1
git -C "$repo" archive -o "$scratch/base.tar" 841198c3 "$base/run.sh" "$base/overlay.mjs" "$base/oracle.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$heavyStudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
