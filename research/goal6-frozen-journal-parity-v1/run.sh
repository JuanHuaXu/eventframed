#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?use a fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
test ! -e "$out/ordinary.txt" && test ! -e "$out/race.txt"
tmp="$(mktemp -d /tmp/ef-frozen-journal-build.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
pub=c01584112736c8955d75c890905509acaebe347d
batch="$here/../goal6-apply-cuts-v1"
epi=internal/epistemic
store=internal/store/libravdbstore
for descriptor in 'signed-lineage-cost-v1 manifest' 'lineage-durable-v1 durable'; do
  read -r dir name <<< "$descriptor"
  git -C "$repo" show "$pub:research/goal3-$dir/${name}_test.go.txt" > "$tmp/$epi/research_lab_${name}_test.go"
done
policy="$here/../goal6-audit-disposition-v1"
node "$policy/instrument-book.mjs" "$tmp/$epi/research_lab_durable_test.go"
cp "$batch/batch.go.txt" "$tmp/$store/research_lab_batch.go"
node "$batch/instrument.mjs" "$tmp/$store/store.go"
phases="$here/../goal6-first-batch-phases-v1"
owner="$here/../goal6-durable-audit-owner-v1"
native="$here/../goal6-native-commit-stages-v1"
cp "$native/owner.go.txt" "$tmp/$store/research_lab_writer_owner.go"
node "$owner/owner.mjs" "$tmp/$store/store.go" "$tmp/$store/tau.go" "$tmp/$store/research_lab_batch.go"
put="$here/../goal6-capture-put-phases-v1"
node "$put/capture.mjs" "$tmp/$store/store.go"
modcache="$(go env GOMODCACHE)"
cp -R "$modcache/github.com/x!darkicex/libravdb@v1.6.13" "$tmp/libra"
chmod -R u+w "$tmp/libra"
cp "$native/native-storage.go.txt" "$tmp/libra/internal/storage/research_native_capture.go"
cp "$native/native-api.go.txt" "$tmp/libra/libravdb/research_native_capture.go"
node "$native/native.mjs" "$tmp/libra/internal/storage/singlefile/engine.go" "$tmp/$store/store.go"
flat="$here/../goal6-flat-audit-rescue-v1"
node "$flat/flat.mjs" "$tmp/$store/store.go"
split="$here/../goal6-flat-split-journal-v1"
node "$split/split.mjs" "$tmp/$store/store.go"
cp "$split/sqlite.go.txt" "$tmp/$store/research_lab_split_journal.go"
cp "$split/binding.go.txt" "$tmp/$store/research_lab_split_binding.go"
cp "$split/binding_test.go.txt" "$tmp/$store/research_lab_split_binding_test.go"
gofmt -w "$tmp/libra/internal/storage/research_native_capture.go" "$tmp/libra/libravdb/research_native_capture.go"
source="$here/../goal6-source-delay-v1"
cp "$source/outbox_test.go.txt" "$tmp/$epi/research_lab_handoff_outbox_test.go"
cp "$phases/handoff_test.go.txt" "$tmp/$epi/research_lab_handoff_test.go"
cp "$source/disposition_test.go.txt" "$tmp/$epi/research_lab_disposition_test.go"
cp "$policy/policy_test.go.txt" "$tmp/$epi/research_lab_disposition_policy_test.go"
cp "$policy/receipt.go.txt" "$tmp/$store/research_lab_receipt.go"
cp "$here/parity_test.go.txt" "$tmp/$epi/research_lab_frozen_journal_test.go"
cp "$flat/oracle_test.go.txt" "$tmp/$epi/research_lab_flat_oracle_test.go"
cp "$phases/load_audit_test.go.txt" "$tmp/$epi/research_lab_burst_test.go"
cp "$source/wake_test.go.txt" "$tmp/$epi/research_lab_wake_test.go"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOTELEMETRY=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp" GOMAXPROCS=4
go mod edit -replace=github.com/xDarkicex/libravdb=./libra
gofmt -w "$epi"/research_lab_*.go "$store"/research_lab_*.go "$store/store.go"
set -o noclobber
if [ "${EF_STABLE_HEAP:-0}" = 1 ]; then
  (cd "$tmp/libra" && go test -mod=readonly -run '^$' -bench '^BenchmarkFlatSearch$' -benchtime=300ms -count=3 ./internal/index/flat) > "$out/bench-stock.txt"
  node "$here/heap.mjs" "$tmp/libra/internal/index/flat/flat.go"
  cp "$here/heap_test.go.txt" "$tmp/libra/internal/index/flat/research_stable_heap_test.go"
  gofmt -w "$tmp/libra/internal/index/flat/flat.go" "$tmp/libra/internal/index/flat/research_stable_heap_test.go"
  (cd "$tmp/libra" && go test -mod=readonly -run '^Test(FlatSearch|LabStableFlatHeap)$' -bench '^BenchmarkFlatSearch$' -benchtime=300ms -count=3 -v ./internal/index/flat) > "$out/bench-heap.txt"
fi
if [ "${EF_STABLE_HEAP:-0}" = 2 ]; then
  cp "$here/public_bench_test.go.txt" "$tmp/libra/libravdb/research_public_bench_test.go"
  gofmt -w "$tmp/libra/libravdb/research_public_bench_test.go"
  go test -mod=readonly -run '^$' -bench '^BenchmarkLabCollectionTieHeap$' -benchtime=300ms -count=3 github.com/xDarkicex/libravdb/libravdb > "$out/bench-stock.txt"
  node "$here/core-tie.mjs" "$tmp/libra/internal/index/flat/core.go" "$tmp/libra/libravdb/collection.go"
  gofmt -w "$tmp/libra/internal/index/flat/core.go" "$tmp/libra/libravdb/collection.go"
  go test -mod=readonly -run '^$' -bench '^BenchmarkLabCollectionTieHeap$' -benchtime=300ms -count=3 github.com/xDarkicex/libravdb/libravdb > "$out/bench-core.txt"
fi
go test -mod=readonly -count=1 -v -run '^TestLabFrozenJournalParity$' ./"$epi" > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -run '^TestLabFrozenJournalParity$' ./"$epi" > "$out/race.txt"
go test -mod=readonly -race -count=1 -v -run '^TestLabSplitJournalBoundReceipt$' ./"$store" > "$out/binding.txt"
