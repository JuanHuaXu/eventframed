#!/bin/sh
set -eu
recallstudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$recallstudy" rev-parse --show-toplevel)}"
export recallstudy
scratch="$(mktemp -d /tmp/ef-daemon-recall.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-contract-v1
git -C "$repo" archive -o "$scratch/base.tar" 96dd54eae8054adeeaee7286961da5ba55d5a46c \
 "$base/run.sh" "$base/measure.sh" "$base/overlay.mjs" "$base/store.go.txt" "$base/client_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$recallstudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs" "$scratch/$base/measure.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"
