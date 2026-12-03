#!/bin/sh
set -eu
probe="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$probe" rev-parse --show-toplevel)}"
test "$(uname -s)/$(uname -m)" = Darwin/arm64
scratch="$(mktemp -d /tmp/ef-sync-prep.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-receipt-fresh-confirm-v1
export probe
git -C "$repo" archive -o "$scratch/fresh.tar" 9cf3fa5582c8a3e5cb489966d7beab724804d6ba "$base"
tar -xf "$scratch/fresh.tar" -C "$scratch"
node "$probe/prepare.mjs" outer "$scratch/$base/run.sh" "$scratch/$base/sync-run.sh"
sh "$scratch/$base/sync-run.sh" "$out" "$repo"
