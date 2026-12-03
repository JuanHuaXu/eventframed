#!/bin/sh
set -eu
work="${1:?isolated build directory}"
out="${2:?output directory}"
st="${3:?store package}"
test "$(pwd -P)" = "$(cd "$work/repo" && pwd -P)"
test -d ./libra
test -d ./sqlite
test -d ./libc
gofmt -w internal/journalgen "$st" sqlite/research_sync_darwin.go libc/research_sync_darwin.go
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
go mod edit -replace=github.com/xDarkicex/libravdb=./libra -replace=modernc.org/sqlite=./sqlite -replace=modernc.org/libc=./libc
set -C
go test -mod=readonly -count=1 -timeout=10m -v -run '^TestResearchSerialTimedRestart$' "./$st" > "$out/ordinary.txt"
EF_RESTART_MARGIN_RACE=1 go test -mod=readonly -race -count=1 -timeout=5m -v -run '^TestResearchSerialTimedRestart$' "./$st" > "$out/race.txt"
printf 'ordinary=32 race=4\n' > "$out/restart-study.done"
