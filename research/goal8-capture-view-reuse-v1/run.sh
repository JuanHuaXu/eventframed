#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
runner=$(node --input-type=module - "$here" <<'JS'
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const here=process.argv[2];
let text=readFileSync(join(here,'../goal8-resumed-load-v1/run.sh'),'utf8');
const layers=['resumed-reclaim','cutoff-pin-trace','resumed-load','cutoff-lease','seal-pipeline','pipeline-attribution'];
const setup=layers.map(n=>'node "$here/../goal8-'+n+'-v1/overlay.mjs"').join('\n');
for(const [a,b] of [
 ['ef-resumed-load.XXXXXX','ef-capture-view-reuse.XXXXXX'],
 ['node "$here/overlay.mjs"',setup+'\nnode "$here/overlay.mjs"\ncp "$here/../goal8-seal-pipeline-v1/guard_test.go.txt" internal/store/libravdbstore/research_seal_pipeline_guard_test.go\ncp "$here/guard_test.go.txt" internal/store/libravdbstore/research_capture_view_reuse_test.go'],
 ['FullBacklogRestart|IdleRaggedCrash','FullBacklogRestart|IdleRaggedCrash|SealPipelineGuard|CaptureViewReuse'],
]){
  if(text.split(a).length!==2)throw Error('Nonunique runner anchor: '+a);
  text=text.replace(a,b);
}
process.stdout.write(text);
JS
)
bash -c "$runner" "$here/run.sh" "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}"
