#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
tmp="$(mktemp -d /tmp/ef-resumed-load.XXXXXX)"
trap 'chmod -R u+w "$tmp"; rm -r "$tmp"' EXIT
export GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOPROXY=off GOSUMDB=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp"
export LIBRAVDB_RESEARCH_CANONICAL_FLAT_TIES=1 LIBRAVDB_RESEARCH_CANONICAL_FLAT_MERGE=1 LIBRAVDB_RESEARCH_RAW_FLAT_MERGE=1
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
git -C "$repo" show 3f4905d77a74c3244486ddcba08905190ff1bb7b:research/placement-baseline/lab.patch > "$tmp/base.patch"
cd "$tmp"
cp -R "$(go env GOMODCACHE)/github.com/x!darkicex/libravdb@v1.6.13" research-native-db
chmod -R u+w research-native-db
git apply --whitespace=nowarn base.patch
node "$here/../goal8-verified-image-memo-v1/overlay.mjs"
node "$here/../goal8-reclaim-wal-v1/batch-overlay.mjs"
node "$here/../goal8-opportunistic-four-v1/overlay.mjs"
node "$here/../goal8-early-credit-v1/overlay.mjs"
node "$here/../goal8-eight-backlog-v1/overlay.mjs"
cp "$here/../goal8-eight-backlog-v1/backlog_test.go.txt" internal/store/libravdbstore/research_full_backlog_restart_test.go
node "$here/../goal8-staged-ready-v1/overlay.mjs"
node "$here/../goal8-staged-load-v1/overlay.mjs"
cp "$here/../goal8-staged-load-v1/mixed_test.go.txt" internal/store/libravdbstore/research_staged_mixed_traffic_test.go
node "$here/../goal8-idle-ragged-v1/overlay.mjs"
node "$here/overlay.mjs"
cp "$here/../goal8-idle-ragged-v1/crash_test.go.txt" internal/store/libravdbstore/research_idle_ragged_crash_test.go
tests='^TestResearch(FullBacklogRestart|IdleRaggedCrash|PlacementDrainCrash|ReceiptRollbackGuard|PristineHandoffGuard|PairReclaimResume)$'
go test -count=1 -timeout=160s -v -run "$tests" ./internal/store/libravdbstore > "$out/ordinary.txt" 2>&1
go test -race -count=1 -timeout=160s -v -run "$tests" ./internal/store/libravdbstore > "$out/race.txt" 2>&1
node "$here/score.mjs" "$out" > "$out/score.jsonl"
