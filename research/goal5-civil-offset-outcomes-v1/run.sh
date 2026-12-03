#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?use a fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
tmp="$(mktemp -d /tmp/ef-civil-outcome-build.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
p="$tmp/internal/packing"
prior="$here/../goal5-tied-target-stages-v1"
cp "$prior/representative.go.txt" "$p/research_lab_representative.go"
cp "$prior/representative_test.go.txt" "$p/research_lab_representative_test.go"
cp "$here/civil_test.go.txt" "$p/research_civil_outcome_test.go"
cp "$(go env GOROOT)/lib/time/zoneinfo.zip" "$tmp/source-zoneinfo.zip"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOTELEMETRY=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp" GOMAXPROCS=4
export EF_LAB_ZONE_ARCHIVE="$tmp/source-zoneinfo.zip"
gofmt -w "$p"/research_*.go
set -C
go test -mod=readonly -count=1 -v -run '^TestLabCivil' ./internal/packing > "$out/plan.txt"
go test -mod=readonly -race -count=1 -v -run '^TestLabCivilScope$' ./internal/packing > "$out/scope-race.txt"
go test -mod=readonly -run '^$' -bench '^BenchmarkLabCivilContrast$' -benchtime=300ms -count=3 ./internal/packing > "$out/bench.txt"
node "$here/label.mjs" "$out"
