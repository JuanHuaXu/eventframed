#!/bin/sh
set -eu
proof="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$proof" rev-parse --show-toplevel)}"
test "$(uname -s)" = Darwin
export EVENTFRAMED_REPLAY_REF=ffc3ab3c7dcacaaed9ea9745f5faf3e0e177d4f0
export proof
prep="$(mktemp -d /tmp/ef-proof-prep.XXXXXX)"
trap 'rm -r "$prep"' EXIT
clone=research/goal8-sidecar-clone-v1
wait=research/goal8-sidecar-seal-lane-v1
repeat=research/goal8-sidecar-sustained-sealing-v1
prior=research/goal8-sidecar-loaded-backup-v1
base=research/goal8-journal-generations-v1
pending=research/goal8-journal-offlock-v1
pair=research/goal8-generation-paired-load-v1
git -C "$repo" archive -o "$prep/lab.tar" "$(git -C "$(dirname "$0")" rev-parse HEAD)" "$clone" "$wait" "$repeat" "$base" "$pending" "$pair"
git -C "$repo" archive -o "$prep/prior.tar" "$EVENTFRAMED_REPLAY_REF" \
 "$prior/run.sh" "$prior/load.mjs" "$prior/backup-overlay.mjs" "$prior/optimistic.go.txt" \
 "$prior/inventory.go.txt" "$prior/optimistic_test.go.txt"
tar -xf "$prep/lab.tar" -C "$prep"
tar -xf "$prep/prior.tar" -C "$prep"
candidate="$prep/$clone"
seal="$prep/$wait"
sustain="$prep/$repeat"
genbase="$prep/$base"
genpending="$prep/$pending"
pairgen="$prep/$pair"
export candidate seal sustain genbase genpending pairgen
node "$candidate/prepare-run.mjs" "$prep/$prior/run.sh" "$prep/$prior/clone.sh"
node "$seal/prepare-run.mjs" "$prep/$prior/clone.sh" "$prep/$prior/seal.sh"
node "$sustain/prepare-run.mjs" "$prep/$prior/seal.sh" "$prep/$prior/sustained.sh"
node "$pairgen/prepare-run.mjs" "$prep/$prior/sustained.sh" "$prep/$prior/paired.sh"
node "$proof/prepare-run.mjs" "$prep/$prior/paired.sh" "$prep/$prior/proof.sh"
sh "$prep/$prior/proof.sh" "$out" "$repo"
