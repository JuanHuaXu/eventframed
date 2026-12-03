#!/bin/sh
set -eu
seal="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$seal" rev-parse --show-toplevel)}"
test "$(uname -s)" = Darwin
export EVENTFRAMED_REPLAY_REF=ffc3ab3c7dcacaaed9ea9745f5faf3e0e177d4f0
export seal
prep="$(mktemp -d /tmp/ef-seal-prep.XXXXXX)"
trap 'rm -r "$prep"' EXIT
clone=research/goal8-sidecar-clone-v1
prior=research/goal8-sidecar-loaded-backup-v1
git -C "$repo" archive -o "$prep/clone.tar" "$(git -C "$(dirname "$0")" rev-parse HEAD)" "$clone"
git -C "$repo" archive -o "$prep/prior.tar" "$EVENTFRAMED_REPLAY_REF" \
 "$prior/run.sh" "$prior/load.mjs" "$prior/backup-overlay.mjs" "$prior/optimistic.go.txt" \
 "$prior/inventory.go.txt" "$prior/optimistic_test.go.txt"
tar -xf "$prep/clone.tar" -C "$prep"
tar -xf "$prep/prior.tar" -C "$prep"
candidate="$prep/$clone"
export candidate
node "$candidate/prepare-run.mjs" "$prep/$prior/run.sh" "$prep/$prior/run-clone.sh"
node "$seal/prepare-run.mjs" "$prep/$prior/run-clone.sh" "$prep/$prior/run-seal.sh"
sh "$prep/$prior/run-seal.sh" "$out" "$repo"
