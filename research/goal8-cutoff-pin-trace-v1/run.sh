#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
base="$here/../goal8-resumed-load-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let text=readFileSync(process.argv[2],'utf8');
for(const [a,b] of [
 ['ef-resumed-load.XXXXXX','ef-cutoff-pin.XXXXXX'],
 ['node "$here/overlay.mjs"','node "$here/../goal8-resumed-reclaim-v1/overlay.mjs"\nnode "$here/overlay.mjs"\nnode "$here/../goal8-resumed-load-v1/overlay.mjs"'],
]){
  if(text.split(a).length!==2)throw Error('Nonunique runner anchor: '+a);
  text=text.replace(a,b);
}
process.stdout.write(text);
JS
)
bash -c "$runner" "$here/run.sh" "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}"
