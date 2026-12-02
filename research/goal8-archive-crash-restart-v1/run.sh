#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
tmp="$(mktemp -d /tmp/ef-archive-crash-restart.XXXXXX)"
trap 'chmod -R u+w "$tmp"; rm -r "$tmp"' EXIT
export GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOPROXY=off GOSUMDB=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp"
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
cd "$tmp"
cp -R "$(go env GOMODCACHE)/github.com/x!darkicex/libravdb@v1.6.13" research-native-db
chmod -R u+w research-native-db
git -C "$repo" show 3f4905d77a74c3244486ddcba08905190ff1bb7b:research/placement-baseline/lab.patch | git apply --whitespace=nowarn
pkg=internal/store/libravdbstore
cp "$here/../goal8-lane-handoff-v1/prototype_test.go.txt" "$pkg/research_lane_exact_test.go"
cp "$here/../goal8-archive-recycle-v1/prototype_test.go.txt" "$pkg/research_archive_recycle_test.go"
cp "$here/../goal8-repeated-archive-v1/prototype_test.go.txt" "$pkg/research_repeated_archives_test.go"
cp "$here/restart_test.go.txt" "$pkg/research_archive_restart_test.go"
node "$here/overlay.mjs"
gofmt -w "$pkg"/research_{lane_exact,archive_recycle,repeated_archives,archive_restart,archive_wave}_test.go
go test -count=1 -timeout=130s -v -run '^TestResearchArchiveCrashRestart$' "./$pkg" > "$out/ordinary.txt" 2>&1
go test -race -count=1 -timeout=145s -v -run '^TestResearchArchiveCrashRestart$' "./$pkg" > "$out/race.txt" 2>&1
node "$here/score.mjs" "$out" > "$out/score.jsonl"
