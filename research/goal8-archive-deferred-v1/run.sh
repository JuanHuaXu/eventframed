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
    'cp "$here/../goal8-archive-deferred-v1/deferred_test.go.txt" "$pkg/research_archive_deferred_test.go"',
  ].join('\n')],
  ['archive_restart,archive_wave}', 'archive_restart,archive_wave,archive_deferred}'],
  ["'^TestResearchArchiveCrashRestart$'","'^TestResearchArchive(CrashRestart|DeferredRecovery)$'"],
  ['node "$here/score.mjs"','node "$here/../goal8-archive-deferred-v1/score.mjs"'],
]){
  const copies=a.includes('CrashRestart')?2:1;
  if(s.split(a).length!==copies+1)throw Error('Missing previous runner boundary: '+a);
  s=s.replaceAll(a,()=>b);
}
process.stdout.write(s);
JS
)
bash -c "$runner" "$base" "$out"
