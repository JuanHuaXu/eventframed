import {fileURLToPath} from 'node:url';

const here=new URL('.',import.meta.url);
process.argv[2]??=fileURLToPath(here);
process.argv[3]=fileURLToPath(new URL('schedule.mjs',here));
await import('../goal6-daemon-audit-reserve-v1/score.mjs');
