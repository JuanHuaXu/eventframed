#!/bin/sh
set -eu
cutoffstudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$cutoffstudy" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
export cutoffstudy
scratch="$(mktemp -d /tmp/ef-audit-cutoff.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal6-daemon-recall-trace-v1
git -C "$repo" archive -o "$scratch/base.tar" 09d1d9e8ff1ed5ebd3b1b48b96cff41bf523ae06 "$base"
tar -xf "$scratch/base.tar" -C "$scratch" "$base/run.sh" "$base/overlay.mjs" "$base/probe.go.txt" "$base/client.go.txt"
node "$cutoffstudy/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
