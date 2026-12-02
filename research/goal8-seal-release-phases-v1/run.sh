#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-worker-release-join-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let source=readFileSync(process.argv[2],'utf8');
const anchor='goal8-worker-release-join-v1/overlay.mjs"';
if(source.split(anchor).length!==2)throw Error('Worker runner overlay hook changed');
source=source.replace(anchor,anchor+String.raw`\nnode "$here/../goal8-seal-release-phases-v1/overlay.mjs"`);
const old='node "$here/score.mjs" "$out" > "$out/worker.jsonl"';
if(source.split(old).length!==2)throw Error('Worker scorer hook changed');
process.stdout.write(source.replace(old,':'));
JS
)
bash -c "$runner" "$base" "$out"
node "$here/score.mjs" "$out" > "$out/seal.jsonl"
