#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
repo="${1:-$(git -C "$study" rev-parse --show-toplevel)}"
scratch="$(mktemp -d /tmp/ef-pinned-fence-control.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal6-daemon-recall-trace-v1/probe.go.txt
git -C "$repo" cat-file blob "7e0edd02:$base" > "$scratch/probe.go"
cp "$study/phase.go.txt" "$scratch/phase.go"
cp "$study/phase_test.go.txt" "$scratch/phase_test.go"
cd "$scratch"
export GOCACHE="$scratch/cache" GOTMPDIR="$scratch" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
go test -race -count=1 -v probe.go phase.go phase_test.go
