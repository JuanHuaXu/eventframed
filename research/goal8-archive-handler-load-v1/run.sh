#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-archive-crash-restart-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let s=readFileSync(process.argv[2],'utf8');
for(const [a,b] of [
  ['node "$here/overlay.mjs"',[
    'node "$here/overlay.mjs"',
    'node "$here/../goal8-archive-staged-ready-v1/overlay.mjs"',
    'node "$here/../goal8-archive-deferred-v1/overlay.mjs"',
    'node "$here/../goal8-archive-handler-v1/overlay.mjs"',
    'cp "$here/../goal8-archive-handler-v1/adapter_test.go.txt" "$pkg/research_archive_handler_test.go"',
    'cp "$here/../goal8-archive-handler-v1/process_test.go.txt" "$pkg/research_archive_process_test.go"',
    'cp "$here/../goal8-archive-handler-load-v1/load_test.go.txt" "$pkg/research_archive_handler_load_test.go"',
    'node "$here/../goal8-archive-handler-load-v1/overlay.mjs"',
  ].join('\n')],
  ['archive_restart,archive_wave}', 'archive_restart,archive_wave,archive_handler,archive_process,archive_handler_load}'],
  ["'^TestResearchArchiveCrashRestart$'","'^TestResearchArchiveHandlerLoad$'"],
  ['node "$here/score.mjs"','node "$here/../goal8-archive-handler-load-v1/score.mjs"'],
]){
  if(s.split(a).length!==(a.includes('CrashRestart')?3:2))throw Error('Missing prior runner boundary: '+a);
  s=s.replaceAll(a,()=>b);
}
process.stdout.write(s);
JS
)
bash -c "$runner" "$base" "$out"
