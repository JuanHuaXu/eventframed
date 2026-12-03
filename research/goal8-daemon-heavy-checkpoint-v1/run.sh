#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-daemon-heavy-checkpoint.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-heavy-query-v1
git -C "$repo" archive -o "$scratch/base.tar" f8797dff "$base/run.sh" "$base/overlay.mjs"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$study/overlay.mjs" "$scratch/$base/overlay.mjs"
rc=0
sh "$scratch/$base/run.sh" "$out" "$repo" || rc=$?
# The pinned parent expects eight waves. This study requires four complete
# waves instead; the scorer verifies their order, controls, and test status.
test "$rc" -eq 0 || test "$rc" -eq 1
node "$study/score.mjs" "$out" > "$out/summary.json"
