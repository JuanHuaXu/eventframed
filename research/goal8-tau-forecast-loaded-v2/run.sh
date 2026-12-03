#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-tau-forecast-build.XXXXXX)"
trap 'rm -r "$work"' EXIT
mkdir "$work/src"
git -C "$repo" archive 86bc7d2591f1d990e678975ebbc736f769925188 | tar -xf - -C "$work/src"
git -C "$repo" archive a7aa4d1c research/goal8-tau-native-ready-batch-v1 research/goal8-tau-collection-batch-v1 research/goal8-tau-arrival-queue-v1 | tar -xf - -C "$work"
basis="$work/research/goal8-tau-native-ready-batch-v1"
batch="$work/research/goal8-tau-collection-batch-v1"
arrivals="$work/research/goal8-tau-arrival-queue-v1"
input="$basis/inputs/research"
cd "$work/src"
mkdir completionlab
for f in observer.go observer_test.go; do cp "$input/goal8-tau-go-reconcile-v1/$f.txt" "completionlab/$f"; done
for f in ledger.go ledger_test.go; do cp "$input/goal8-tau-go-ack-v1/$f.txt" "completionlab/$f"; done
cp "$input/goal8-tau-go-ack-loaded-v1/loaded_test.go.txt" completionlab/loaded_test.go
cp "$input/goal8-tau-go-foreground-phase-v1/trace.go.txt" internal/store/lab_phase.go
for d in goal8-tau-go-publisher-rate-v1 goal8-tau-go-terminal-reserve-v1 goal8-tau-go-foreground-phase-v1 goal8-tau-go-result-isolation-v1; do
  node "$input/$d/prepare.mjs" completionlab/loaded_test.go
done
node "$batch/prepare.mjs"
node "$batch/adapter.mjs" "$basis"
node "$arrivals/prepare.mjs"
cp "$arrivals/queue.go.txt" completionlab/queue_lab.go
node "$here/prepare.mjs"
gofmt -w completionlab internal/store/lab_phase.go internal/service/service.go internal/store/libravdbstore/store.go internal/store/libravdbstore/lab_tau_result_batch.go
export GOCACHE="$work/cache" GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOWORK=off GOTMPDIR="$work" GOMAXPROCS=4
set -C
node --test "$here/design.test.mjs" > "$out/design.txt"
node "$here/design.mjs" > "$out/calibration.json"
go test -race -v -count=1 -run '^TestTauForecastLoadedV2$/^0$' ./completionlab > "$out/race.txt"
go test -v -count=1 -run '^TestTauForecastLoadedV2$' ./completionlab > "$out/ordinary.txt"
