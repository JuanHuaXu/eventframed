#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
runner=$(node --input-type=module - "$here" <<'JS'
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const here=process.argv[2];
let text=readFileSync(join(here,'../goal8-resumed-load-v1/run.sh'),'utf8');
const layers=['resumed-reclaim','cutoff-pin-trace','resumed-load','cutoff-lease','seal-pipeline','pipeline-attribution','capture-view-reuse','capture-bind-notify','twelve-slot-headroom','required-ragged','retire-first','ready-eight','live-eight','recall-offer-trace','image-cutoff','rank-hydrate'];
const setup=layers.map(n=>'node "$here/../goal8-'+n+'-v1/overlay.mjs"').join('\n');
const guards=['seal-pipeline','capture-view-reuse','capture-bind-notify','retire-first','live-eight','image-cutoff'];
const install=guards.map(n=>'cp "$here/../goal8-'+n+'-v1/guard_test.go.txt" internal/store/libravdbstore/research_'+n.replaceAll('-','_')+'_test.go').join('\n');
for(const [a,b] of [
 ['ef-resumed-load.XXXXXX','ef-fast-recall-capture-trace.XXXXXX'],
 ['node "$here/overlay.mjs"',setup+'\nnode "$here/overlay.mjs"\n'+install],
 ['FullBacklogRestart|IdleRaggedCrash','FullBacklogRestart|IdleRaggedCrash|RequiredRaggedCrash|EightReclaimCrash|SealPipelineGuard|CaptureViewReuse|CaptureBindNotify|RetireFirstPrefetch|LiveEightGate|ImageCutoffParity|RankHydrateParity'],
 ['go test -count=1','ordinary=0\nrace=0\ngo test -count=1'],
 ['> "$out/ordinary.txt" 2>&1','> "$out/ordinary.txt" 2>&1 || ordinary=$?'],
 ['> "$out/race.txt" 2>&1','> "$out/race.txt" 2>&1 || race=$?'],
 ['node "$here/score.mjs" "$out" > "$out/score.jsonl"','node "$here/score.mjs" "$out" > "$out/score.jsonl"\nif (( ordinary || race )); then\n  printf "At least one replay failed: ordinary=%d race=%d\\n" "$ordinary" "$race" >&2\n  exit 1\nfi'],
]){
  if(text.split(a).length!==2)throw Error('Nonunique runner anchor: '+a);
  text=text.replace(a,b);
}
process.stdout.write(text);
JS
)
bash -c "$runner" "$here/run.sh" "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}"
