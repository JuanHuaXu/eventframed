#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?usage: bash run.sh EXISTING_OUTPUT_DIRECTORY}" && pwd -P)"
base="$here/../goal8-archive-handler-load-v1/run.sh"
export EF_ARCHIVE_ACTIVE_GUARD_ONLY="${EF_ARCHIVE_ACTIVE_GUARD_ONLY:-0}"
runner=$(node --input-type=module - "$base" <<'JS'
import {readFileSync} from 'node:fs';
let s=readFileSync(process.argv[2],'utf8');
const q=String.fromCharCode(39);
const line=name=>'    '+q+'node "$here/../goal8-archive-'+name+'-v1/overlay.mjs"'+q+',';
for(const [a,b] of [
 [line('handler-load'),['handler-load','audit-admission','handler-late-decode','recall-lanes','recall-borrow','repin','start-parallel','start-reuse','conflict-window','pending-native','pending-wait','active-read'].map(line).join('\n')],
 ['archive_process,archive_handler_load}', 'archive_process,archive_handler_load,archive_audit,archive_decode,archive_lanes,archive_borrow,archive_repin,archive_start,archive_start_reuse,archive_window_probe,archive_pending_native,archive_wait_pending,archive_active_read}'],
 ['node "$here/../goal8-archive-handler-load-v1/score.mjs"','node "$here/../goal8-archive-active-read-v1/score.mjs"'],
]){
 if(s.split(a).length!==2)throw Error('Missing active read runner anchor: '+a);
 s=s.replace(a,()=>b);
}
const score='node "$here/../goal8-archive-active-read-v1/score.mjs" "$out" > "$out/score.jsonl"';
const guarded='if [ "$EF_ARCHIVE_ACTIVE_GUARD_ONLY" != 1 ]; then '+score+'; fi';
s=s.replace('process.stdout.write(s);','s=s.replace("-timeout=130s","-timeout=200s").replace("-timeout=145s","-timeout=220s");\ns=s.replace('+JSON.stringify(score)+','+JSON.stringify(guarded)+');\nprocess.stdout.write(s);');
process.stdout.write(s);
JS
)
bash -c "$runner" "$base" "$out"
