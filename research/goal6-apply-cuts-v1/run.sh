#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?use a fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
test ! -e "$out/ordinary.txt" && test ! -e "$out/race.txt"
tmp="$(mktemp -d /tmp/ef-apply-cuts-build.XXXXXX)"
trap 'rm -r "$tmp"' EXIT
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 go.mod go.sum internal | tar -x -C "$tmp"
publication=c01584112736c8955d75c890905509acaebe347d
epi=internal/epistemic
store=internal/store/libravdbstore
for descriptor in 'signed-lineage-cost-v1 manifest' 'lineage-durable-v1 durable' 'lineage-booking-queue-v1 queue'; do
  read -r dir name <<< "$descriptor"
  git -C "$repo" show "$publication:research/goal3-$dir/${name}_test.go.txt" > "$tmp/$epi/research_lab_${name}_test.go"
done
cp "$here/load_test.go.txt" "$tmp/$epi/research_lab_ready_load_test.go"
cp "$here/audit_test.go.txt" "$tmp/$epi/research_lab_ready_audit_test.go"
cp "$here/batch.go.txt" "$tmp/$store/research_lab_batch.go"
cp "$here/batch_test.go.txt" "$tmp/$store/research_lab_batch_test.go"
cp "$here/cuts_test.go.txt" "$tmp/$store/research_lab_cuts_test.go"
node "$here/instrument.mjs" "$tmp/$store/store.go"
cd "$tmp"
export GOWORK=off GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOTELEMETRY=off GOCACHE="$tmp/cache" GOTMPDIR="$tmp" GOMAXPROCS=4
gofmt -w "$epi"/research_lab_*.go "$store"/research_lab_*.go "$store/store.go"
set -o noclobber
go test -mod=readonly -race -count=1 -v -run '^Test(LabReadyProcessCuts|LabReadyBatch(Parity|Rollback)|BayesianJournalSurvivesRestartAndRejectsConflict|ConcurrentBayesianJournalsRemainDurable)$' ./"$store" > "$out/batch-tests.txt"
go test -mod=readonly -count=1 -v -run '^TestLabReadyApplyShifted$' ./"$epi" > "$out/ordinary.txt"
go test -mod=readonly -race -count=1 -v -run '^Test(LabReadyApplyShifted|LabDurableCrash|AuthenticatedEvidenceBoundaries|IssuerRotationAndRevocation)$' ./"$epi" > "$out/race.txt"
