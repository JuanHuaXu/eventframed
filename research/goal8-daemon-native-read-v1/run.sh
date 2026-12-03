#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-daemon-native-read.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-fresh-read-v1
git -C "$repo" archive -o "$scratch/base.tar" 6e63166a "$base/run.sh" "$base/overlay.mjs" "$base/fresh.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_NATIVE_READ_STUDY="$study"
node "$study/overlay.mjs" "$scratch/$base"
if [ "${3:-}" = "lease-control" ]; then
  export EF_NATIVE_PIN_CONTROL_LOG="$out/lease-control.txt"
  export EF_NATIVE_PIN_CONTROL_CACHE="$scratch/control-cache"
  mkdir "$EF_NATIVE_PIN_CONTROL_CACHE"
  code=0
  sh "$scratch/$base/run.sh" "$out" "$repo" || code=$?
  # An inherited driver can map the directed stop code to 1.
  test "$code" -eq 73 || test "$code" -eq 1
  grep -q '^--- PASS: TestResearchPinnedCutRetirement ' "$EF_NATIVE_PIN_CONTROL_LOG"
  exit 0
fi
if [ "${3:-}" = "oracle-control" ]; then
  export EF_NATIVE_PIN_ORACLE_CONTROL=1
  code=0
  sh "$scratch/$base/run.sh" "$out" "$repo" || code=$?
  # The inherited driver normally requires eight waves. This mode runs one.
  test "$code" -eq 1 || test "$code" -eq 0
  grep -q '^--- PASS: TestResearchDaemonContract ' "$out/contract.txt"
  test "$(rg -c '^DAEMON_WAVE ' "$out/contract.txt")" -eq 1
  exit 0
fi
sh "$scratch/$base/run.sh" "$out" "$repo"
node "$study/score.mjs" "$out" > "$out/summary.json"
