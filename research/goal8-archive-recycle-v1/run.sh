#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
tmp="$(mktemp -d /tmp/ef-archive-recycle.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
pkg="$tmp/internal/store/libravdbstore"
cp "$here/../goal8-lane-handoff-v1/prototype_test.go.txt" "$pkg/research_lane_exact_test.go"
cp "$here/prototype_test.go.txt" "$pkg/research_archive_recycle_test.go"
cp "$here/lifecycle_test.go.txt" "$pkg/research_archive_recycle_lifecycle_test.go"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOPROXY=off GOSUMDB=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp"
gofmt -w "$pkg"/research_{lane_exact,archive_recycle,archive_recycle_lifecycle}_test.go
go test -count=1 -timeout=100s -v -run '^TestResearchArchiveRecycle' ./internal/store/libravdbstore > "$out/ordinary.txt" 2>&1
go test -race -count=1 -timeout=130s -v -run '^TestResearchArchiveRecycle' ./internal/store/libravdbstore > "$out/race.txt" 2>&1
node "$here/score.mjs" "$out" > "$out/score.jsonl"
