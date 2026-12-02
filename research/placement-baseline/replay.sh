#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash replay.sh EXISTING_OUTPUT_DIRECTORY [all|benchmark|crash8|crash16]}" && pwd -P)"
mode="${2:-all}"
case "$mode" in all|benchmark|crash8|crash16) ;; *) exit 64 ;; esac
tmp="$(mktemp -d /tmp/ef-placement-replay.XXXXXX)"
trap 'chmod -R u+w "$tmp"; rm -r "$tmp"' EXIT
export GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp"
# The pinned backend reads these flags at package initialization.
export LIBRAVDB_RESEARCH_CANONICAL_FLAT_TIES=1 LIBRAVDB_RESEARCH_CANONICAL_FLAT_MERGE=1 LIBRAVDB_RESEARCH_RAW_FLAT_MERGE=1
base=86bc7d2591f1d990e678975ebbc736f769925188

prepare() {
  local dst="$1"
  mkdir "$dst"
  git -C "$repo" archive "$base" go.mod go.sum internal | tar -x -C "$dst"
  (
    cd "$dst"
    go mod download github.com/xDarkicex/libravdb@v1.6.13
    cp -R "$(go env GOMODCACHE)/github.com/x!darkicex/libravdb@v1.6.13" research-native-db
    chmod -R u+w research-native-db
    git apply --whitespace=nowarn "$here/lab.patch"
  )
}

if [[ "$mode" == all || "$mode" == benchmark ]]; then
  prepare "$tmp/benchmark"
  (
    cd "$tmp/benchmark/research-native-db"
    go test -race -count=1 -run '^TestEventFrameAlignedCutoff$' ./internal/index/flat > "$out/alignment.txt" 2>&1
  )
  (
    cd "$tmp/benchmark"
    tests='^TestResearch(PlacementRestartLoad|PlacementDrainCrash|ReceiptRollbackGuard|PristineHandoffGuard)$'
    go test -count=1 -v -run "$tests" ./internal/store/libravdbstore > "$out/ordinary.txt" 2>&1
    EF_MIX_RACE=1 go test -race -count=1 -timeout=45s -v -run "$tests" ./internal/store/libravdbstore > "$out/race.txt" 2>&1
  )
  node "$here/score.mjs" "$out"
fi

for cut in crash8 crash16; do
  if [[ "$mode" != all && "$mode" != "$cut" ]]; then continue; fi
  prepare "$tmp/$cut"
  (
    cd "$tmp/$cut"
    git apply --whitespace=nowarn "$here/$cut.patch"
    go test -count=1 -v -run '^TestResearchDeferredCompactCrash$' ./internal/store/libravdbstore > "$out/$cut-ordinary.txt" 2>&1
    go test -race -count=1 -timeout=45s -v -run '^TestResearchDeferredCompactCrash$' ./internal/store/libravdbstore > "$out/$cut-race.txt" 2>&1
  )
done
