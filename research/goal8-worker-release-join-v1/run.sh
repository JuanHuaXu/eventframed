#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-fast-recall-capture-trace-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
const source=readFileSync(process.argv[2],'utf8');
const anchor='+install],';
if(source.split(anchor).length!==2)throw Error('Runner overlay hook changed');
process.stdout.write(source.replace(anchor,
  anchor.slice(0,-2)+String.raw`+'\nnode "$here/../goal8-worker-release-join-v1/overlay.mjs"'],`));
JS
)
bash -c "$runner" "$base" "$out"
node "$here/score.mjs" "$out" > "$out/worker.jsonl"
