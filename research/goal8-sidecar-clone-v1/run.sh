#!/bin/sh
set -eu
candidate="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$candidate" rev-parse --show-toplevel)}"
test "$(uname -s)" = Darwin
export EVENTFRAMED_REPLAY_REF=ffc3ab3c7dcacaaed9ea9745f5faf3e0e177d4f0
export candidate
prep="$(mktemp -d /tmp/ef-clone-prep.XXXXXX)"
trap 'rm -r "$prep"' EXIT
prior=research/goal8-sidecar-loaded-backup-v1
git -C "$repo" archive -o "$prep/prior.tar" "$EVENTFRAMED_REPLAY_REF" \
 "$prior/run.sh" "$prior/load.mjs" "$prior/backup-overlay.mjs" "$prior/optimistic.go.txt" \
 "$prior/inventory.go.txt" "$prior/optimistic_test.go.txt"
tar -xf "$prep/prior.tar" -C "$prep"
node "$candidate/prepare-run.mjs" "$prep/$prior/run.sh" "$prep/$prior/run-clone.sh"
sh "$prep/$prior/run-clone.sh" "$out" "$repo"
