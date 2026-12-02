#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "$1" && pwd -P)"
base="$here/../goal5-native-exact-v1/run.sh"
runner=$(node --input-type=module - "$base" <<'JS'
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
let s=readFileSync(process.argv[2],'utf8');
const stages=['audit','admission','audit-cost','width','journal-suffix','journal-batch','batch-crash','sealed-scan','sealed-open','live-retry','early-stale','early-confirm'].map(x=>"row('goal5-native-"+x+"-v1')");
for(const [a,b] of [
 ["row('goal5-native-exact-v1')].join", ["row('goal5-native-exact-v1')",...stages].join(",")+"].join"],
 ['../goal5-native-exact-v1/score.mjs','../goal5-native-early-confirm-v1/score.mjs'],
 ['-timeout=200s','-timeout=300s'],
 ['-timeout=220s','-timeout=360s'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
process.stdout.write(s);
JS
)
bash -c "$runner" "$base" "$out"
