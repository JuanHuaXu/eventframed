import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const clocks=['aligned','shifted'];
const counts={};
let seeds;
for(const clock of clocks){
  const report=JSON.parse(readFileSync(join(dir,clock,'summary.json'),'utf8'));
  assert.equal(report.clock,clock);
  seeds??=Object.keys(report.comparisons).sort();
  assert.deepEqual(Object.keys(report.comparisons).sort(),seeds);
  const arms={};
  for(const w of Object.values(report.waves))for(const [name,a] of Object.entries(w)){
    const x=arms[name]??={historyMisses:0,timely:0,starts:0,nominations:0};
    x.historyMisses+=a.service.audit.late;
    x.timely+=a.worker.timely;
    x.starts+=a.worker.dispatches;
    x.nominations+=a.worker.cohorts.ordinary.Nominated+a.worker.cohorts.earlier.Nominated;
  }
  counts[clock]={passes:report.passes,arms};
}
console.log(JSON.stringify({passes:clocks.every(c=>counts[c].passes),counts},null,2));
