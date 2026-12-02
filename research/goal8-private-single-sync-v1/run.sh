#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-fast-recall-capture-trace-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let source=readFileSync(process.argv[2],'utf8');
const anchor='+install],';
if(source.split(anchor).length!==2)throw Error('Runner overlay hook changed');
source=source.replace(anchor,anchor.slice(0,-2)+String.raw`+'\nnode "$here/../goal8-private-single-sync-v1/overlay.mjs"'],`);
const scorer='node "$here/score.mjs" "$out" > "$out/score.jsonl"';
if(source.split(scorer).length!==3)throw Error('Runner scorer hook changed');
const last=source.lastIndexOf(scorer);
process.stdout.write(source.slice(0,last)+':'+source.slice(last+scorer.length));
JS
)
bash -c "$runner" "$base" "$out"
node "$here/score.mjs" "$out" > "$out/score.jsonl"
