#!/bin/sh
set -eu
selection="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$selection" rev-parse --show-toplevel)}"
export selection
export EVENTFRAMED_JOURNAL_REPLAY_REF=3dc1f0cda349a8309c1e74a1a129d827770c946d
scratch="$(mktemp -d /tmp/ef-window-load.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
water=research/goal8-journal-watermark-v1
git -C "$repo" archive -o "$scratch/water.tar" "$EVENTFRAMED_JOURNAL_REPLAY_REF" \
 "$water/run.sh" "$water/overlay.mjs" "$water/early.go.txt" "$water/early_test.go.txt" "$water/store.go.txt"
git -C "$repo" archive -o "$scratch/plan.tar" "$EVENTFRAMED_JOURNAL_REPLAY_REF" \
 research/goal8-watermark-tail-v1/window.go
tar -xf "$scratch/water.tar" -C "$scratch"
tar -xf "$scratch/plan.tar" -C "$scratch"
export selection_plan="$scratch/research/goal8-watermark-tail-v1/window.go"
node "$selection/overlay.mjs" prepare "$scratch/$water/overlay.mjs"
sh "$scratch/$water/run.sh" "$out" "$repo"
