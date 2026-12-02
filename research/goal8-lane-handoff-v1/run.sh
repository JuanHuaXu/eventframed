#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
tmp="$(mktemp -d /tmp/ef-lane-handoff.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
cp "$here/prototype_test.go.txt" "$tmp/internal/store/libravdbstore/research_lane_handoff_probe_test.go"
cp "$here/recovery_test.go.txt" "$tmp/internal/store/libravdbstore/research_lane_handoff_recovery_test.go"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOPROXY=off GOSUMDB=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp"
gofmt -w internal/store/libravdbstore/research_lane_handoff_*_test.go
go test -count=1 -timeout=100s -v -run '^TestResearchLaneHandoff' ./internal/store/libravdbstore > "$out/ordinary.txt" 2>&1
go test -race -count=1 -timeout=130s -v -run '^TestResearchLaneHandoff' ./internal/store/libravdbstore > "$out/race.txt" 2>&1
node "$here/score.mjs" "$out" > "$out/score.jsonl"
