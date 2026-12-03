#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?use a fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
tmp="$(mktemp -d /tmp/ef-root-proof-build.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
p="$tmp/internal/packing"
prior="$here/../goal5-tied-target-stages-v1"
cp "$prior/representative.go.txt" "$p/research_lab_representative.go"
cp "$prior/representative_test.go.txt" "$p/research_lab_representative_test.go"
cp "$here/proof.go.txt" "$p/research_lab_rooted_proof.go"
cp "$here/proof_test.go.txt" "$p/research_lab_rooted_proof_test.go"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOTELEMETRY=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp" GOMAXPROCS=4
gofmt -w "$p"/research_lab_*.go
set -C
go test -mod=readonly -count=1 -v -run '^TestLabRootedProof' ./internal/packing > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -run '^TestLabRootedProof' ./internal/packing > "$out/race.txt"
go test -mod=readonly -run '^$' -bench '^BenchmarkLabRootedProof(WithAcquisition)?$' -benchtime=300ms -count=3 ./internal/packing > "$out/bench.txt"
