#!/bin/sh
set -eu
restart_study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$restart_study" rev-parse --show-toplevel)}"
export restart_study
scratch="$(mktemp -d /tmp/ef-restart-study.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-staged-serial-confirm-v1
git -C "$repo" archive -o "$scratch/base.tar" 9e325a849e2500c46eb566ea32962f2fb64ff968 \
 "$base/run.sh" "$base/overlay.mjs" "$base/restart.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
test ! -e "$out/restart-study.done"
node "$restart_study/overlay.mjs" prepare "$scratch/$base/overlay.mjs"
node "$restart_study/overlay.mjs" blocks "$scratch/$base/restart.go.txt"
rc=0
sh "$scratch/$base/run.sh" "$out" "$repo" || rc=$?
# The isolated inner driver stops before the unrelated serving suite.
if test "$rc" -eq 74 && test -f "$out/restart-study.done"; then
  test "$(rg -c '^SERIAL_TIMED_RESTART ' "$out/ordinary.txt")" -eq 32
  test "$(rg -c '^SERIAL_TIMED_RESTART ' "$out/race.txt")" -eq 4
else
  printf 'Restart-only driver did not finish (status %s).\n' "$rc" >&2
  exit 1
fi
