#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-archive-handler-load-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let s=readFileSync(process.argv[2],'utf8');
const q=String.fromCharCode(39);
const line=name=>'    '+q+'node "$here/../goal8-archive-'+name+'-v1/overlay.mjs"'+q+',';
for(const [a,b] of [
 [line('handler-load'),[line('handler-load'),line('audit-admission')].join('\n')],
 ['archive_process,archive_handler_load}', 'archive_process,archive_handler_load,archive_audit}'],
 ['node "$here/../goal8-archive-handler-load-v1/score.mjs"','node "$here/../goal8-archive-audit-admission-v1/score.mjs"'],
]){
 if(s.split(a).length!==2)throw Error('Missing audit runner anchor: '+a);
 s=s.replace(a,()=>b);
}
const marker='process.stdout.write(s);';
s=s.replace(marker,'s=s.replace("-timeout=130s","-timeout=230s").replace("-timeout=145s","-timeout=260s");\n'+marker);
process.stdout.write(s);
JS
)
bash -c "$runner" "$base" "$out"
