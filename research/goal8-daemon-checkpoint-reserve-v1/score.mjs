import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

const here=new URL('.',import.meta.url);
const [, , clock,dir]=process.argv;
assert.ok(clock==='aligned'||clock==='shifted','provide the arrival clock family');
process.argv[2]=dir??fileURLToPath(new URL(clock+'/',here));
process.argv[3]=fileURLToPath(new URL('schedule.mjs',here));
process.argv[4]=clock;
await import('../goal6-daemon-audit-reserve-v1/score.mjs');
