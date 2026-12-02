#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
tmp="$(mktemp -d /tmp/ef-archive-batch-spare.XXXXXX)"
trap 'chmod -R u+w "$tmp"; rm -r "$tmp"' EXIT
export GOWORK=off GOTOOLCHAIN=local GOTELEMETRY=off GOPROXY=off GOSUMDB=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp"
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
cd "$tmp"
goModCache=$(go env GOMODCACHE)
cp -R "$goModCache/github.com/x!darkicex/libravdb@v1.6.13" research-native-db
chmod -R u+w research-native-db
git -C "$repo" show 3f4905d77a74c3244486ddcba08905190ff1bb7b:research/placement-baseline/lab.patch | git apply --whitespace=nowarn
pkg="internal/store/libravdbstore"
cp "$here/../goal8-lane-handoff-v1/prototype_test.go.txt" "$pkg/research_lane_exact_test.go"
cp "$here/../goal8-archive-recycle-v1/prototype_test.go.txt" "$pkg/research_archive_recycle_test.go"
cp "$here/../goal8-archive-recycle-v1/lifecycle_test.go.txt" "$pkg/research_archive_recycle_lifecycle_test.go"
cp "$here/timing_test.go.txt" "$pkg/research_archive_batch_timing_test.go"
node "$here/overlay.mjs"
gofmt -w "$pkg"/research_{lane_exact,archive_recycle,archive_recycle_lifecycle,archive_batch_timing}_test.go
guards='^TestResearchArchiveRecycle(Lifecycle|Crash|MissingReplacement)$'
for build in ordinary race; do
 args=()
 if [[ "$build" == race ]]; then args+=(-race); fi
 {
   EF_ARCHIVE_BATCH_HINT=0 EF_ARCHIVE_SPARE_HINT=0 go test ${args[@]+"${args[@]}"} -count=1 -timeout=130s -v -run "^TestResearchArchive(BatchTiming|Recycle(Lifecycle|Crash|MissingReplacement))$" "./$pkg"
   EF_ARCHIVE_BATCH_HINT=1 EF_ARCHIVE_SPARE_HINT=1 go test ${args[@]+"${args[@]}"} -count=1 -timeout=130s -v -run "$guards" "./$pkg"
 } > "$out/$build.txt" 2>&1
done
node "$here/score.mjs" "$out" > "$out/score.jsonl"
