#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-seal-release-phases-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let source=readFileSync(process.argv[2],'utf8');
const anchor='goal8-seal-release-phases-v1/overlay.mjs"';
if(source.split(anchor).length!==2)throw Error('Seal overlay hook changed');
source=source.replace(anchor,anchor+String.raw`\nnode "$here/../goal8-private-close-phases-v1/overlay.mjs"`);
process.stdout.write(source);
JS
)
bash -c "$runner" "$base" "$out"
node "$here/score.mjs" "$out" > "$out/close.jsonl"
