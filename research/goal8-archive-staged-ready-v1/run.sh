#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-archive-crash-restart-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let s=readFileSync(process.argv[2],'utf8');
for(const [a,b] of [
  ['node "$here/overlay.mjs"','node "$here/overlay.mjs"\nnode "$here/../goal8-archive-staged-ready-v1/overlay.mjs"'],
  ['node "$here/score.mjs"','node "$here/../goal8-archive-staged-ready-v1/score.mjs"'],
]){
  if(s.split(a).length!==2)throw Error('Missing runner hook: '+a);
  s=s.replace(a,b);
}
process.stdout.write(s);
JS
)
bash -c "$runner" "$base" "$out"
