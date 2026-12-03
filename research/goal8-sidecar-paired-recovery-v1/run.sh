#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-paired-recovery-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
git -C "$repo" archive -o "$work/src.tar" 86bc7d2591f1d990e678975ebbc736f769925188
split=research/goal6-flat-split-journal-v1
iso=research/goal6-handler-journal-isolation-v1
width=research/goal6-handler-width-audit-v1
git -C "$repo" archive -o "$work/lab.tar" "${EVENTFRAMED_REPLAY_REF:-HEAD}" "$split/split.mjs" "$split/binding.go.txt" "$split/sqlite.go.txt" \
  "$iso/sidecar.mjs" "$width/store-trace.mjs" "$width/trace.go.txt"
mkdir "$work/repo"
tar -xf "$work/src.tar" -C "$work/repo"
tar -xf "$work/lab.tar" -C "$work"
cd "$work/repo"
st=internal/store/libravdbstore
cp "$work/$split/binding.go.txt" "$st/research_sidecar_binding.go"
cp "$work/$split/sqlite.go.txt" "$st/research_sidecar.go"
cp "$work/$width/trace.go.txt" "$st/research_foreground_trace.go"
cp "$here/init.go.txt" "$st/research_pair_init.go"
cp "$here/backup.go.txt" "$st/research_pair_backup.go"
cp "$here/recovery_test.go.txt" "$st/research_pair_test.go"
node "$work/$split/split.mjs" "$st/store.go"
node "$work/$width/store-trace.mjs" "$st/store.go"
node "$work/$iso/sidecar.mjs" "$st/store.go" "$st/research_sidecar.go"
node "$here/guard.mjs" "$st/store.go" "$st/research_sidecar.go"
gofmt -w "$st"
export GOCACHE="$work/cache" GOTMPDIR="$work" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
set -C
focused='^Test(ReservationCuts|RefuseUnreservedAndMissing|PairedBackup|PairedBackupCuts)$'
go test -mod=readonly -count=1 -v -timeout=3m -run "$focused" "./$st" > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -timeout=3m -run "$focused" "./$st" > "$out/race.txt"
