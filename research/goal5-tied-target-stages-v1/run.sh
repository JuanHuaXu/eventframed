#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?use a fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
tmp="$(mktemp -d /tmp/ef-tied-target-build.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
modcache="$(go env GOMODCACHE)"
cp -R "$modcache/github.com/x!darkicex/libravdb@v1.6.13" "$tmp/libra"
chmod -R u+w "$tmp/libra"
node "$here/../goal6-frozen-journal-parity-v1/core-tie.mjs" "$tmp/libra/internal/index/flat/core.go" "$tmp/libra/libravdb/collection.go"
node "$here/../goal6-flat-audit-rescue-v1/flat.mjs" "$tmp/internal/store/libravdbstore/store.go"
node "$here/stage.mjs" "$tmp/internal/service/service.go"
cp "$here/stage.go.txt" "$tmp/internal/service/research_lab_recall_stage.go"
cp "$here/stages_test.go.txt" "$tmp/internal/service/research_lab_recall_stage_test.go"
cp "$here/representative.go.txt" "$tmp/internal/packing/research_lab_representative.go"
cp "$here/representative_test.go.txt" "$tmp/internal/packing/research_lab_representative_test.go"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOTELEMETRY=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp" GOMAXPROCS=4
go mod edit -replace=github.com/xDarkicex/libravdb=./libra
gofmt -w internal/service/research_lab_recall_stage*.go internal/service/service.go internal/store/libravdbstore/store.go
set -o noclobber
go test -mod=readonly -count=1 -v -run '^TestLabTiedTargetStages$' ./internal/service > "$out/stages.txt"
go test -mod=readonly -race -count=1 -v -run '^TestLabRequestRepresentativeControls$' ./internal/packing > "$out/controls.txt"
go test -mod=readonly -count=3 -run '^$' -bench '^BenchmarkLabRequestRepresentative$' -benchtime=300ms ./internal/packing > "$out/bench.txt"
