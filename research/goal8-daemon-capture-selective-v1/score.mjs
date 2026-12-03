import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=new URL('.',import.meta.url);
process.argv[2]??=fileURLToPath(here);
process.argv[3]=fileURLToPath(new URL('schedule.mjs',here));
const controls=readFileSync(join(process.argv[2],'checkpoint-controls.txt'),'utf8');
for(const name of ['dwell_contract','selective_arrivals','capture_process_cut/before-commit','capture_process_cut/after-commit'])
  assert.ok(controls.includes('PASS: TestResearchNativeCheckpoint/'+name),'missing directed control '+name);
await import('../goal6-daemon-audit-reserve-v1/score.mjs');
