#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-handler-audit-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/src.tar" 86bc7d2591f1d990e678975ebbc736f769925188
mkdir "$work/repo"
tar -xf "$work/src.tar" -C "$work/repo"
cd "$work/repo"
modcache="$(go env GOMODCACHE)"
cp -R "$modcache/github.com/x!darkicex/libravdb@v1.6.13" "$work/repo/libra"
chmod -R u+w "$work/repo/libra"
mkdir -p internal/handleraudit
cp "$here/handler_test.go" internal/handleraudit/
cp "$here/engine.go.txt" libra/internal/storage/singlefile/research_audit_probe.go
cp "$here/libra.go.txt" libra/libravdb/research_audit_probe.go
cp "$here/store.go.txt" internal/store/libravdbstore/research_audit_probe.go
node "$here/native.mjs" libra/internal/storage/singlefile/engine.go libra/libravdb/temporal.go
gofmt -w internal/handleraudit internal/store/libravdbstore/research_audit_probe.go libra/internal/storage/singlefile/research_audit_probe.go libra/internal/storage/singlefile/engine.go libra/libravdb/research_audit_probe.go libra/libravdb/temporal.go
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
go mod edit -replace=github.com/xDarkicex/libravdb=./libra
set -C
go test -mod=readonly -count=1 -v -timeout=3m ./internal/handleraudit > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -timeout=3m -run 'TestPhaseIsolation|TestHandlerAuditTrace/^burst$/^17539$' ./internal/handleraudit > "$out/race.txt"
