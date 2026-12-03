#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?use an existing output directory}" && pwd -P)"
tmp="$(mktemp -d /tmp/ef-refresh-lineage-lab.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOTELEMETRY=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp" GOMAXPROCS=4
cp "$here/../goal3-signed-lineage-cost-v1/manifest_test.go.txt" internal/epistemic/research_lineage_manifest_test.go
cp "$here/refresh_test.go.txt" internal/epistemic/research_lineage_refresh_test.go
gofmt -w internal/epistemic/research_lineage_{manifest,refresh}_test.go
go test -mod=readonly -race -count=1 -run 'Test(LabLineageScope|LabLineageRefresh|IssuerRotationAndRevocation)$' -v ./internal/epistemic > "$out/race.txt"
go test -mod=readonly -run '^$' -bench '^BenchmarkLabLineageRefresh$' -benchmem -benchtime=150ms -count=3 ./internal/epistemic > "$out/bench.txt"
