#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
source_dir="$here/../goal8-resumed-load-v1"
runner=$(node --input-type=module - "$source_dir/run.sh" <<'JS'
import {readFileSync} from 'node:fs';
let text=readFileSync(process.argv[2],'utf8');
const anchors=[
  ['ef-resumed-load.XXXXXX','ef-resumed-reclaim.XXXXXX'],
  ['node "$here/overlay.mjs"','node "$here/../goal8-resumed-load-v1/overlay.mjs"\nnode "$here/overlay.mjs"'],
  ['node "$here/score.mjs" "$out" > "$out/score.jsonl"','node "$here/../goal8-resumed-load-v1/score.mjs" "$out" > "$out/serving.jsonl"\nnode "$here/score.mjs" "$out" > "$out/reclaim.jsonl"'],
];
for(const [a,b] of anchors){
  if(text.split(a).length!==2)throw Error('Nonunique runner anchor: '+a);
  text=text.replace(a,b);
}
process.stdout.write(text);
JS
)
bash -c "$runner" "$here/run.sh" "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}"
