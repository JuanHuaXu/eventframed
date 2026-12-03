#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
test "$(uname -s)" = Darwin
work="$(mktemp -d /tmp/ef-gen-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/module.tar" 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum
tar -xf "$work/module.tar" -C "$work"
mkdir "$work/journalgen"
cp "$here/journal.go.txt" "$work/journalgen/journal.go"
cp "$here/journal_test.go.txt" "$work/journalgen/journal_test.go"
cd "$work"
gofmt -w journalgen
export GOPROXY=off GOSUMDB=off GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOCACHE="$work/cache" GOTMPDIR="$work" GOMAXPROCS=4
set -C
go test -mod=readonly -count=1 -v -timeout=3m ./journalgen > "$out/ordinary.txt"
go test -mod=readonly -count=1 -v -timeout=3m -race -run 'TestGeneration(Contracts|ProcessCuts)$' ./journalgen > "$out/race.txt"
