#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-audit-admission-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/src.tar" 86bc7d2591f1d990e678975ebbc736f769925188
git -C "$repo" archive -o "$work/lab.tar" "${EVENTFRAMED_REPLAY_REF:-HEAD}" research/goal6-pinned-audit-batch-v1/audit.go research/goal6-pinned-audit-batch-v1/audit_test.go
mkdir "$work/repo"
tar -xf "$work/src.tar" -C "$work/repo"
tar -xf "$work/lab.tar" -C "$work"
cd "$work/repo"
mkdir -p internal/pinnedaudit
cp "$work/research/goal6-pinned-audit-batch-v1/"*.go "$here/admit.go" "$here/admit_test.go" internal/pinnedaudit/
node "$here/overlay.mjs" internal/pinnedaudit/audit_test.go
gofmt -w internal/pinnedaudit/
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
set -C
go test -mod=readonly -count=1 -v -timeout=4m ./internal/pinnedaudit > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -timeout=3m -run 'TestAdmissionContract|TestPinnedIntegrity|TestLoadedPinnedAudit/^burst$/^dense$/^70571$' ./internal/pinnedaudit > "$out/race.txt"
