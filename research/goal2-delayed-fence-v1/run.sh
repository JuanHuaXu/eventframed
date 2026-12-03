#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-delayed-fence-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive c2489b58 research/goal2-delayed-mix-v1 | tar -xf - -C "$work"
prior="$work/research/goal2-delayed-mix-v1/run.sh"
node "$here/runner.mjs" "$prior"
sh -n "$prior"
export EF_FENCE_SOURCE="$here"
sh "$prior" "$out" "$repo"
