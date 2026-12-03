#!/bin/sh
set -eu
startup_study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$startup_study" rev-parse --show-toplevel)}"
export startup_study
scratch="$(mktemp -d /tmp/ef-first-capture.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-serial-restart-margin-v1
git -C "$repo" archive -o "$scratch/base.tar" c3f1c0ce4e1aa63e53ace32b1883f4fbcdc1e6c6 \
 "$base/run.sh" "$base/overlay.mjs" "$base/measure.sh"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$startup_study/overlay.mjs" prepare "$scratch/$base/overlay.mjs" "$scratch/$base/run.sh" "$scratch/$base/measure.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"
