#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-daemon-audit-unphased.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal6-daemon-audit-reserve-v1
git -C "$repo" archive -o "$scratch/base.tar" 9bb304d7 "$base/run.sh" "$base/overlay.mjs" "$base/reserve.go.txt" "$base/reserve_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_AUDIT_UNPHASED_STUDY="$study"
node "$study/overlay.mjs" "$scratch/$base/overlay.mjs"
sh "$scratch/$base/run.sh" "$out" "$repo"
