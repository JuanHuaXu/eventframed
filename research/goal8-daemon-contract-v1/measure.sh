#!/bin/sh
set -eu
work="${1:?isolated build directory}"
out="${2:?output directory}"
st="${3:?store package}"
test "$(pwd -P)" = "$(cd "$work/repo" && pwd -P)"
test -d ./libra
test -d ./sqlite
test -d ./libc
cp "$daemonstudy/store.go.txt" "$st/research_daemon_contract.go"
cp "$daemonstudy/client_test.go.txt" cmd/eventframed/research_daemon_contract_test.go
node "$daemonstudy/overlay.mjs" apply "$st/store.go" cmd/eventframed/main.go
gofmt -w internal/journalgen "$st" cmd/eventframed sqlite/research_sync_darwin.go libc/research_sync_darwin.go
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
go mod edit -replace=github.com/xDarkicex/libravdb=./libra -replace=modernc.org/sqlite=./sqlite -replace=modernc.org/libc=./libc
set -C
go build -mod=readonly -o "$work/eventframed-fixture" ./cmd/eventframed
EF_DAEMON_FIXTURE_EXE="$work/eventframed-fixture" go test -mod=readonly -count=1 -timeout=12m -v -run '^TestResearchDaemonContract$' ./cmd/eventframed > "$out/contract.txt"
printf 'configured daemon replay completed\n' > "$out/restart-study.done"
