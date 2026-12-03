#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-daemon-checkpoint-reserve.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-phase-factor-v1
export EF_CHECKPOINT_RESERVE_STUDY="$study"
for clock in aligned shifted; do
  mkdir "$scratch/$clock" "$out/$clock"
  git -C "$repo" archive -o "$scratch/base.tar" e2e16411 "$base/run.sh" "$base/overlay.mjs"
  tar -xf "$scratch/base.tar" -C "$scratch/$clock"
  export EF_CHECKPOINT_RESERVE_CLOCK="$clock"
  node "$study/overlay.mjs" "$scratch/$clock/$base/overlay.mjs"
  sh "$scratch/$clock/$base/run.sh" "$out/$clock" "$repo"
done
