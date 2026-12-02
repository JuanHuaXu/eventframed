#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
tmp="$(mktemp -d /tmp/ef-repeated-archive.XXXXXX)"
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
cp "$here/prototype_test.go.txt" "$pkg/research_repeated_archives_test.go"
cp "$here/load_test.go.txt" "$pkg/research_repeated_archive_load_test.go"
gofmt -w "$pkg"/research_{lane_exact,archive_recycle,repeated_archives,repeated_archive_load}_test.go
kind="${2:-base}"
if [[ "$kind" == cutoff ]]; then export EF_REPEAT_ARCHIVE_CUTOFF=1; else export EF_REPEAT_ARCHIVE_CUTOFF=0; fi
go test -count=1 -timeout=120s -v -run '^TestResearchRepeatedArchive' "./$pkg" > "$out/ordinary.txt" 2>&1
go test -race -count=1 -timeout=140s -v -run '^TestResearchRepeatedArchive' "./$pkg" > "$out/race.txt" 2>&1
node "$here/score.mjs" "$out" "$kind" > "$out/score.jsonl"
