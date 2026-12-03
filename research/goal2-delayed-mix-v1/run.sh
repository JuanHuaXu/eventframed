#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-delayed-mix-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
set --
for d in sequential-paired-switch dual-proxy-budget gated-shrink late-hmm context-veto matured-recent neutral-intersection neutral-pending pessimistic-hmm mature-proxy-routing shrink transfer marker-episode signed-marker release-label-marker independent-read-schedule; do
 set -- "$@" "research/goal2-$d-v1"
done
git -C "$repo" archive ac59b14e "$@" | tar -xf - -C "$work"
mkdir "$work/src"
cd "$work/src"
export GOCACHE="$work/cache" GOTMPDIR="$work" GOTOOLCHAIN=local GOPROXY=off GOSUMDB=off GOTELEMETRY=off GOWORK=off GOMAXPROCS=4
node "$work/research/goal2-release-label-marker-v1/stage.mjs"
node "$work/research/goal2-independent-read-schedule-v1/prepare.mjs"
cp "$work/research/goal2-independent-read-schedule-v1/schedule_test.go.txt" schedule_test.go
node "$here/prepare.mjs"
cp "$here/mix.go.txt" mix.go
cp "$here/mix_test.go.txt" mix_test.go
gofmt -w label_test.go mix.go mix_test.go
set -C
go test -race -count=1 -run '^Test(PacedLabels|ReleasedLabelControls|DelayedMixControls)$' -v > "$out/checks.txt"
go test -count=1 -run '^TestDelayedMixStudy$' -v > "$out/ordinary.txt"
