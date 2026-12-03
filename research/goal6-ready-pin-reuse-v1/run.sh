#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-ready-pin-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/src.tar" 86bc7d2591f1d990e678975ebbc736f769925188
old=research/goal6-handler-audit-trace-v1
git -C "$repo" archive -o "$work/lab.tar" "${EVENTFRAMED_REPLAY_REF:-HEAD}" "$old/handler_test.go" "$old/engine.go.txt" "$old/libra.go.txt" "$old/store.go.txt" "$old/native.mjs"
mkdir "$work/repo"
tar -xf "$work/src.tar" -C "$work/repo"
tar -xf "$work/lab.tar" -C "$work"
prior="$work/$old"
cd "$work/repo"
modcache="$(go env GOMODCACHE)"
cp -R "$modcache/github.com/x!darkicex/libravdb@v1.6.13" "$work/repo/libra"
chmod -R u+w "$work/repo/libra"
mkdir -p internal/handleraudit
cp "$prior/handler_test.go" internal/handleraudit/
cp "$here/ready.go.txt" internal/handleraudit/ready.go
cp "$here/ready_test.go.txt" internal/handleraudit/ready_test.go
cp "$prior/engine.go.txt" libra/internal/storage/singlefile/research_audit_probe.go
cp "$prior/libra.go.txt" libra/libravdb/research_audit_probe.go
cp "$prior/store.go.txt" internal/store/libravdbstore/research_audit_probe.go
cp "$here/retention.go.txt" internal/store/libravdbstore/research_lease_count.go
node "$prior/native.mjs" libra/internal/storage/singlefile/engine.go libra/libravdb/temporal.go
node "$here/overlay.mjs" internal/handleraudit/handler_test.go
gofmt -w internal/handleraudit internal/store/libravdbstore/research*.go libra/internal/storage/singlefile/research_audit_probe.go libra/internal/storage/singlefile/engine.go libra/libravdb/research_audit_probe.go libra/libravdb/temporal.go
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
go mod edit -replace=github.com/xDarkicex/libravdb=./libra
set -C
go test -mod=readonly -count=1 -v -timeout=3m ./internal/handleraudit > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -timeout=3m -run 'TestPhaseIsolation|TestReady.*|TestHandlerAuditTrace/^burst$/^cluster$/^52813$' ./internal/handleraudit > "$out/race.txt"
