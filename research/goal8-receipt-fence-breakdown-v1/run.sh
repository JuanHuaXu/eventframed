#!/bin/sh
set -eu
phases="$(cd "$(dirname "$0")" && pwd -P)"
repo="${2:-$(git -C "$phases" rev-parse --show-toplevel)}"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
scratch="$(mktemp -d /tmp/ef-fence-phases.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-receipt-sync-attribution-v1
export phases
git -C "$repo" archive -o "$scratch/prior.tar" 1dde4b20fff0669b2edbf5938c3a7bb0ee7a8b16 \
 "$base/run.sh" "$base/prepare.mjs" "$base/probe.mjs"
tar -xf "$scratch/prior.tar" -C "$scratch"
node "$phases/overlay.mjs" prepare "$scratch/$base/prepare.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
