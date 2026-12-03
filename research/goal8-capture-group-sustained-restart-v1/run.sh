#!/bin/sh
set -eu
soak="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$soak" rev-parse --show-toplevel)}"
replay_ref="${EVENTFRAMED_JOURNAL_REPLAY_REF:-$(git -C "$repo" rev-parse HEAD)}"
export EVENTFRAMED_JOURNAL_REPLAY_REF="$replay_ref"
scratch="$(mktemp -d /tmp/ef-capture-soak.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-capture-group-paired-load-v1
export soak
git -C "$repo" archive -o "$scratch/base.tar" "$replay_ref" "$base/run.sh" "$base/overlay.mjs" "$base/cuts.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$soak/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
test "$(rg -c '^CAPTURE_SOAK ' "$out/race.txt")" -eq 4
