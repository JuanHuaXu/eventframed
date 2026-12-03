#!/bin/sh
set -eu
study="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$study" rev-parse --show-toplevel)}"
test -z "$(ls -A "$out")"
scratch="$(mktemp -d /tmp/ef-published-decision.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-daemon-cut-receipt-v1
git -C "$repo" archive -o "$scratch/base.tar" baaff114 "$base/run.sh" "$base/overlay.mjs" "$base/cut.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
export EF_DECISION_STUDY="$study"
node "$study/overlay.mjs" "$scratch/$base"
if [ "${3:-}" = "race-control" ]; then
  export EF_DECISION_HARDENED=1
  export EF_DECISION_CLOCK=aligned
  export EF_DECISION_CONTROL_LOG="$out/decision-control.txt"
  export EF_DECISION_CONTROL_CACHE="$scratch/control-cache"
  mkdir "$EF_DECISION_CONTROL_CACHE"
  code=0
  sh "$scratch/$base/run.sh" "$out" "$repo" || code=$?
  test "$code" -eq 73 || test "$code" -eq 1
  grep -q '^--- PASS: TestResearchPublishedDecision ' "$EF_DECISION_CONTROL_LOG"
  exit 0
fi
if [ "${3:-}" = "hardened" ]; then export EF_DECISION_HARDENED=1; fi
for clock in aligned shifted; do
  export EF_DECISION_CLOCK="$clock"
  mkdir "$out/$clock"
  sh "$scratch/$base/run.sh" "$out/$clock" "$repo"
  node "$study/score.mjs" "$clock" "$out/$clock" > "$out/$clock/summary.json"
done
node "$study/matrix.mjs" "$out" > "$out/matrix.json"
