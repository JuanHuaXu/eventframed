#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
test "$(uname -s)" = Darwin
work="$(mktemp -d /tmp/ef-offlock-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/module.tar" 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum
tar -xf "$work/module.tar" -C "$work"
prior=research/goal8-journal-generations-v1
git -C "$repo" archive -o "$work/prior.tar" "$(git -C "$(dirname "$0")" rev-parse HEAD)" "$prior/journal.go.txt" "$prior/journal_test.go.txt"
tar -xf "$work/prior.tar" -C "$work"
mkdir "$work/journalgen"
cp "$work/$prior/journal.go.txt" "$work/journalgen/journal.go"
cp "$work/$prior/journal_test.go.txt" "$work/journalgen/journal_test.go"
cp "$here/handoff.go.txt" "$work/journalgen/handoff.go"
cp "$here/handoff_test.go.txt" "$work/journalgen/handoff_test.go"
node "$here/overlay.mjs" "$work/journalgen/journal.go"
cd "$work"
gofmt -w journalgen
export GOPROXY=off GOSUMDB=off GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOCACHE="$work/cache" GOTMPDIR="$work" GOMAXPROCS=4
set -C
tests='^Test(GenerationContracts|GenerationProcessCuts|WritesDuringPending|PendingRecovery'
go test -mod=readonly -count=1 -v -timeout=3m -run "$tests|PendingOverlap)$" ./journalgen > "$out/ordinary.txt"
go test -mod=readonly -count=1 -v -timeout=3m -race -run "$tests)$" ./journalgen > "$out/race.txt"
