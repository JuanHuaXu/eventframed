#!/bin/sh
set -eu
daemonstudy="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$daemonstudy" rev-parse --show-toplevel)}"
export daemonstudy
scratch="$(mktemp -d /tmp/ef-daemon-study.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-serial-restart-margin-v1
git -C "$repo" archive -o "$scratch/base.tar" c3f1c0ce4e1aa63e53ace32b1883f4fbcdc1e6c6 \
 "$base/run.sh" "$base/overlay.mjs" "$base/measure.sh"
tar -xf "$scratch/base.tar" -C "$scratch"
cp "$daemonstudy/measure.sh" "$scratch/$base/measure.sh"
node "$daemonstudy/overlay.mjs" driver "$scratch/$base/run.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"
