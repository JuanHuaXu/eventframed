#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY [profile|batch]}" && pwd -P)"
mode="${2:-profile}"
case "$mode" in profile|batch) ;; *) exit 64 ;; esac
tmp="$(mktemp -d /tmp/ef-reclaim-wal.XXXXXX)"
trap 'chmod -R u+w "$tmp"; rm -r "$tmp"' EXIT
export GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOPROXY=off GOSUMDB=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp"
export LIBRAVDB_RESEARCH_CANONICAL_FLAT_TIES=1 LIBRAVDB_RESEARCH_CANONICAL_FLAT_MERGE=1 LIBRAVDB_RESEARCH_RAW_FLAT_MERGE=1
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
git -C "$repo" show 3f4905d77a74c3244486ddcba08905190ff1bb7b:research/placement-baseline/lab.patch > "$tmp/base.patch"
cd "$tmp"
cp -R "$(go env GOMODCACHE)/github.com/x!darkicex/libravdb@v1.6.13" research-native-db
chmod -R u+w research-native-db
git apply --whitespace=nowarn base.patch
for layer in goal8-verified-image-memo-v1 goal8-reclaim-phases-v1 goal8-reclaim-wal-v1; do
  node "$here/../$layer/overlay.mjs"
done
cp "$here/../goal8-verified-image-memo-v1/memo_test.go.txt" internal/store/libravdbstore/research_view_memo_test.go
if [[ "$mode" == batch ]]; then
  node "$here/batch-overlay.mjs"
  cp "$here/batch_test.go.txt" internal/store/libravdbstore/research_durable_delete_batch_test.go
  tests='^TestResearch(DurableDeleteBatch|PairReclaimResume)$'
  go test -count=1 -v -run "$tests" ./internal/store/libravdbstore > "$out/batch-ordinary.txt" 2>&1
  go test -race -count=1 -v -run "$tests" ./internal/store/libravdbstore > "$out/batch-race.txt" 2>&1
  node "$here/score-batch.mjs" "$out" > "$out/batch.jsonl"
  exit 0
fi
tests='^TestResearch(ViewMemoGuard|PlacementRestartLoad|PlacementDrainCrash|ReceiptRollbackGuard|PristineHandoffGuard|PairReclaimResume)$'
go test -count=1 -v -run "$tests" ./internal/store/libravdbstore > "$out/ordinary.txt" 2>&1
EF_MIX_RACE=1 go test -race -count=1 -timeout=60s -v -run "$tests" ./internal/store/libravdbstore > "$out/race.txt" 2>&1
node "$here/../goal8-verified-image-memo-v1/score.mjs" "$out" > "$out/serving.jsonl"
node "$here/../goal8-reclaim-phases-v1/score.mjs" "$out" > "$out/reclaim.jsonl"
node "$here/score.mjs" "$out" > "$out/wal.jsonl"
