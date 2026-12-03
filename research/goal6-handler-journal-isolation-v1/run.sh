#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-sidecar-load-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/src.tar" 86bc7d2591f1d990e678975ebbc736f769925188
old=research/goal6-handler-audit-trace-v1
pin=research/goal6-ready-pin-reuse-v1
width=research/goal6-handler-width-audit-v1
split=research/goal6-flat-split-journal-v1
git -C "$repo" archive -o "$work/lab.tar" "${EVENTFRAMED_REPLAY_REF:-HEAD}" \
  "$old/handler_test.go" "$old/engine.go.txt" "$old/libra.go.txt" "$old/store.go.txt" "$old/native.mjs" \
  "$pin/ready.go.txt" "$pin/ready_test.go.txt" "$pin/retention.go.txt" "$pin/overlay.mjs" \
  "$width/trace.go.txt" "$width/overlay.mjs" "$width/store-trace.mjs" \
  "$split/split.mjs" "$split/binding.go.txt" "$split/binding_test.go.txt" "$split/sqlite.go.txt"
mkdir "$work/repo"
tar -xf "$work/src.tar" -C "$work/repo"
tar -xf "$work/lab.tar" -C "$work"
prior="$work/$old"
ready="$work/$pin"
wd="$work/$width"
sq="$work/$split"
cd "$work/repo"
modcache="$(go env GOMODCACHE)"
cp -R "$modcache/github.com/x!darkicex/libravdb@v1.6.13" "$work/repo/libra"
chmod -R u+w "$work/repo/libra"
mkdir -p internal/handleraudit
st=internal/store/libravdbstore
cp "$prior/handler_test.go" internal/handleraudit/
cp "$ready/ready.go.txt" internal/handleraudit/ready.go
cp "$ready/ready_test.go.txt" internal/handleraudit/ready_test.go
cp "$here/sidecar_test.go.txt" internal/handleraudit/sidecar_test.go
cp "$prior/engine.go.txt" libra/internal/storage/singlefile/research_audit_probe.go
cp "$prior/libra.go.txt" libra/libravdb/research_audit_probe.go
cp "$prior/store.go.txt" "$st/research_audit_probe.go"
cp "$ready/retention.go.txt" "$st/research_lease_count.go"
cp "$wd/trace.go.txt" "$st/research_foreground_trace.go"
cp "$sq/binding.go.txt" "$st/research_sidecar_binding.go"
cp "$sq/binding_test.go.txt" "$st/research_sidecar_binding_test.go"
cp "$sq/sqlite.go.txt" "$st/research_sidecar.go"
node "$prior/native.mjs" libra/internal/storage/singlefile/engine.go libra/libravdb/temporal.go
node "$ready/overlay.mjs" internal/handleraudit/handler_test.go
node "$wd/overlay.mjs" internal/handleraudit/handler_test.go
node "$here/handler.mjs" internal/handleraudit/handler_test.go
node "$sq/split.mjs" "$st/store.go"
node "$wd/store-trace.mjs" "$st/store.go"
node "$here/sidecar.mjs" "$st/store.go" "$st/research_sidecar.go"
gofmt -w internal/handleraudit "$st" libra/internal/storage/singlefile/research_audit_probe.go libra/internal/storage/singlefile/engine.go libra/libravdb/research_audit_probe.go libra/libravdb/temporal.go
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
go mod edit -replace=github.com/xDarkicex/libravdb=./libra
set -C
go test -mod=readonly -count=1 -v -run '^TestLabSplitJournalBoundReceipt$' "./$st" > "$out/binding.txt"
go test -mod=readonly -count=1 -v -timeout=3m ./internal/handleraudit > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -timeout=3m -run 'TestFrozenJournalParity|TestSidecarAfterAckDeath|TestHandlerAuditTrace/^burst$/^26839$' ./internal/handleraudit > "$out/race.txt"
