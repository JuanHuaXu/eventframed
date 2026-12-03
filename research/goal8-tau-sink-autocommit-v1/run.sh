#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-tau-sink-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive 8cf3cdc7 research/goal8-tau-forecast-loaded-v2 | tar -xf - -C "$work"
prior="$work/research/goal8-tau-forecast-loaded-v2/run.sh"
node "$here/runner.mjs" "$prior"
sh -n "$prior"
export EF_SINK_SOURCE="$here"
sh "$prior" "$out" "$repo"
