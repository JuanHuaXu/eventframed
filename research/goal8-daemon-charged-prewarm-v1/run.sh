#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-charged-prewarm.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-published-decision-v1
git -C "$repo" archive -o "$scratch/base.tar" b3338e85 "$base/run.sh" "$base/overlay.mjs" "$base/decision.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_PREWARM_STUDY="$study"
export EF_DECISION_CLOCK=aligned EF_DECISION_HARDENED=1
node "$study/overlay.mjs" "$scratch/$base"
if [ "${3:-}" = "race-control" ]; then
  export EF_PREWARM_CONTROL_LOG="$out/prewarm-control.txt"
  export EF_PREWARM_CONTROL_CACHE="$scratch/control-cache"
  mkdir "$EF_PREWARM_CONTROL_CACHE"
  code=0
  sh "$scratch/$base/run.sh" "$out" "$repo" || code=$?
  test "$code" -eq 73 || test "$code" -eq 1
  grep -q '^--- PASS: TestResearchChargedPrewarm ' "$EF_PREWARM_CONTROL_LOG"
  exit 0
fi
sh "$scratch/$base/run.sh" "$out" "$repo"
node "$study/score.mjs" "$out" > "$out/summary.json"
