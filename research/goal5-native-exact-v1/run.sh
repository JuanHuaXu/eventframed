#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?use an existing output directory}" && pwd -P)"
base="$here/../goal8-archive-handler-load-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
let s=readFileSync(process.argv[2],'utf8');
const q=String.fromCharCode(39);
const row=p=>'    '+q+'node "$here/../'+p+'/overlay.mjs"'+q+',';
const stages=['handler-load','audit-admission','handler-late-decode','recall-lanes','recall-borrow','repin','start-parallel','start-reuse','conflict-window','pending-native','pending-wait','active-read','audit-expiry','audit-pacing','audit-hydration','audit-factorial','audit-pressure'];
for(const [a,b] of [
 [row('goal8-archive-handler-load-v1'),[...stages.map(x=>row('goal8-archive-'+x+'-v1')),row('goal5-native-exact-v1')].join('\n')],
 ['archive_process,archive_handler_load}', 'archive_process,archive_handler_load,archive_audit,archive_decode,archive_lanes,archive_borrow,archive_repin,archive_start,archive_start_reuse,archive_window_probe,archive_pending_native,archive_wait_pending,archive_active_read,archive_audit_expiry}'],
 ['node "$here/../goal8-archive-handler-load-v1/score.mjs"','node "$here/../goal5-native-exact-v1/score.mjs"'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
s=s.replace('process.stdout.write(s);','s=s.replace("-timeout=130s","-timeout=200s").replace("-timeout=145s","-timeout=220s");\nprocess.stdout.write(s);');
process.stdout.write(s);
JS
)
bash -c "$runner" "$base" "$out"
