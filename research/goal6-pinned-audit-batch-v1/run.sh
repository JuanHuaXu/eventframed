#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-pinned-audit-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/src.tar" 86bc7d2591f1d990e678975ebbc736f769925188
mkdir "$work/repo"
tar -xf "$work/src.tar" -C "$work/repo"
cd "$work/repo"
mkdir -p internal/pinnedaudit
cp "$here/audit.go" "$here/audit_test.go" internal/pinnedaudit/
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
set -C
go test -mod=readonly -count=1 -v -timeout=3m ./internal/pinnedaudit > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -timeout=3m -run 'TestPinnedIntegrity|TestPinnedCapacityAndInvalidRow|TestLoadedPinnedAudit/^dense$/^3125$' ./internal/pinnedaudit > "$out/race.txt"
