#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
runner=$(node --input-type=module - "$here" <<'JS'
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const here=process.argv[2];
let text=readFileSync(join(here,'../goal8-resumed-load-v1/run.sh'),'utf8');
const layers=['resumed-reclaim','cutoff-pin-trace','resumed-load','cutoff-lease','seal-pipeline','pipeline-attribution','capture-view-reuse','capture-bind-notify','capture-offer-trace'];
const setup=layers.map(n=>'node "$here/../goal8-'+n+'-v1/overlay.mjs"').join('\n');
const guards=['seal-pipeline','capture-view-reuse','capture-bind-notify'];
const install=guards.map(n=>'cp "$here/../goal8-'+n+'-v1/guard_test.go.txt" internal/store/libravdbstore/research_'+n.replaceAll('-','_')+'_test.go').join('\n');
for(const [a,b] of [
 ['ef-resumed-load.XXXXXX','ef-capacity-release-trace.XXXXXX'],
 ['node "$here/overlay.mjs"',setup+'\nnode "$here/overlay.mjs"\n'+install],
 ['FullBacklogRestart|IdleRaggedCrash','FullBacklogRestart|IdleRaggedCrash|SealPipelineGuard|CaptureViewReuse|CaptureBindNotify'],
 ['node "$here/score.mjs" "$out" > "$out/score.jsonl"','node "$here/../goal8-capture-offer-trace-v1/score.mjs" "$out" > "$out/serving.jsonl"\nnode "$here/score.mjs" "$out" > "$out/score.jsonl"'],
]){
  if(text.split(a).length!==2)throw Error('Nonunique runner anchor: '+a);
  text=text.replace(a,b);
}
process.stdout.write(text);
JS
)
bash -c "$runner" "$here/run.sh" "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}"
