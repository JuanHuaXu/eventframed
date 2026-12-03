#!/bin/sh
set -eu
sustain="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$sustain" rev-parse --show-toplevel)}"
test "$(uname -s)" = Darwin
export EVENTFRAMED_REPLAY_REF=ffc3ab3c7dcacaaed9ea9745f5faf3e0e177d4f0
export sustain
prep="$(mktemp -d /tmp/ef-sustain-prep.XXXXXX)"
trap 'rm -r "$prep"' EXIT
clone=research/goal8-sidecar-clone-v1
wait=research/goal8-sidecar-seal-lane-v1
prior=research/goal8-sidecar-loaded-backup-v1
git -C "$repo" archive -o "$prep/lab.tar" "$(git -C "$(dirname "$0")" rev-parse HEAD)" "$clone" "$wait"
git -C "$repo" archive -o "$prep/prior.tar" "$EVENTFRAMED_REPLAY_REF" \
 "$prior/run.sh" "$prior/load.mjs" "$prior/backup-overlay.mjs" "$prior/optimistic.go.txt" \
 "$prior/inventory.go.txt" "$prior/optimistic_test.go.txt"
tar -xf "$prep/lab.tar" -C "$prep"
tar -xf "$prep/prior.tar" -C "$prep"
candidate="$prep/$clone"
seal="$prep/$wait"
export candidate seal
node "$candidate/prepare-run.mjs" "$prep/$prior/run.sh" "$prep/$prior/clone.sh"
node "$seal/prepare-run.mjs" "$prep/$prior/clone.sh" "$prep/$prior/seal.sh"
node "$sustain/prepare-run.mjs" "$prep/$prior/seal.sh" "$prep/$prior/sustained.sh"
sh "$prep/$prior/sustained.sh" "$out" "$repo"
