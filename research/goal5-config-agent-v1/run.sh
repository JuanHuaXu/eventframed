#!/bin/sh
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
mode="${1:?plan or labels}"
out="$(cd "${2:?output directory}" && pwd -P)"
repo="${3:-$(git -C "$here" rev-parse --show-toplevel)}"
work="$(mktemp -d /tmp/ef-config-agent-run.XXXXXX)"
trap 'rm -r "$work"' EXIT
mkdir "$work/home"
export GOCACHE="$work/cache" GOTMPDIR="$work" GO111MODULE=off GOWORK=off GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOTELEMETRY=off GOMAXPROCS=4
old=28120e284e7974e422b6d0afaaa3a774aca0441b
target=86bc7d2591f1d990e678975ebbc736f769925188
git -C "$repo" show "$target:internal/config/config.go" | sed '1s/^package config$/package main/' > "$work/target.go"
cp "$here/probe.go" "$work/probe.go"
go build -o "$work/target" "$work/target.go" "$work/probe.go"
case "$mode" in
 plan)
  git -C "$repo" show "$old:internal/config/config.go" | sed '1s/^package config$/package main/' > "$work/old.go"
  go build -o "$work/old" "$work/old.go" "$work/probe.go"
  git -C "$repo" show "$target:internal/config/config_test.go" > "$work/config_test.go"
  go build -o "$work/collect" "$here/collect.go"
  "$work/collect" cases "$work/config_test.go" > "$work/cases.json"
  node "$here/plan.mjs" "$out" "$work" ;;
 labels)
  node "$here/label.mjs" "$out" "$work" ;;
 *) exit 2 ;;
esac
