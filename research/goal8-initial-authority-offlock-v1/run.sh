#!/bin/sh
set -eu
initial="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$initial" rev-parse --show-toplevel)}"
test "$(uname -s)" = Darwin
export EVENTFRAMED_REPLAY_REF=ffc3ab3c7dcacaaed9ea9745f5faf3e0e177d4f0
export initial
prep="$(mktemp -d /tmp/ef-init-prep.XXXXXX)"
trap 'rm -r "$prep"' EXIT
clone=research/goal8-sidecar-clone-v1
wait=research/goal8-sidecar-seal-lane-v1
repeat=research/goal8-sidecar-sustained-sealing-v1
prior=research/goal8-sidecar-loaded-backup-v1
base=research/goal8-journal-generations-v1
pending=research/goal8-journal-offlock-v1
pair=research/goal8-generation-paired-load-v1
proofdir=research/goal8-generation-proof-stage-v1
fencedir=research/goal8-paired-fence-admission-v1
fairdir=research/goal8-fair-paired-admission-v1
finaldir=research/goal8-final-authority-offlock-v1
git -C "$repo" archive -o "$prep/lab.tar" "$(git -C "$(dirname "$0")" rev-parse HEAD)" "$clone" "$wait" "$repeat" "$base" "$pending" "$pair" "$proofdir" "$fencedir" "$fairdir" "$finaldir"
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
proof="$prep/$proofdir"
fences="$prep/$fencedir"
fair="$prep/$fairdir"
final="$prep/$finaldir"
export candidate seal sustain genbase genpending pairgen proof fences fair final
node "$candidate/prepare-run.mjs" "$prep/$prior/run.sh" "$prep/$prior/clone.sh"
node "$seal/prepare-run.mjs" "$prep/$prior/clone.sh" "$prep/$prior/seal.sh"
node "$sustain/prepare-run.mjs" "$prep/$prior/seal.sh" "$prep/$prior/sustained.sh"
node "$pairgen/prepare-run.mjs" "$prep/$prior/sustained.sh" "$prep/$prior/paired.sh"
node "$proof/prepare-run.mjs" "$prep/$prior/paired.sh" "$prep/$prior/proof.sh"
node "$fences/prepare-run.mjs" "$prep/$prior/proof.sh" "$prep/$prior/fences.sh"
node "$fair/prepare-run.mjs" "$prep/$prior/fences.sh" "$prep/$prior/fair.sh"
node "$final/prepare-run.mjs" "$prep/$prior/fair.sh" "$prep/$prior/final.sh"
node "$initial/prepare-run.mjs" "$prep/$prior/final.sh" "$prep/$prior/initial.sh"
sh "$prep/$prior/initial.sh" "$out" "$repo"
