import {readFileSync} from 'node:fs';

const old=new URL('../goal8-archive-crash-restart-v1/score.mjs',import.meta.url);
let source=readFileSync(old,'utf8');
for(const [a,b] of [
  ["['cutoff','cutoffBatch','cutoffBatch','cutoff']","['cutoff','cutoffStaged','cutoffStaged','cutoff']"],
  ["c.Adopted===(mode==='cutoff'?1:0)",'c.Adopted===1'],
  ['  assert(r.SkippedPaths>0&&r.PeakPaths<=20);',
   '  assert(r.SkippedPaths>0&&r.PeakPaths<=20);\n  assert.equal(r.Proofs,r.RecallUS.length);\n  assert(r.OracleUS>0);'],
  ['    peakPaths:r.PeakPaths','    oracleTotalMs:r.OracleUS/1000,peakPaths:r.PeakPaths'],
  ['    assert(r.ExitToFirstAckUS>r.ExitToReadyUS);',
   '    assert(r.ExitToFirstAckUS>r.ExitToReadyUS);\n    const staged=r.Mode==="cutoffStaged";\n    assert.equal(r.EmptyAtReady,staged?1:2);\n    assert.equal(r.DeferredUS>0,staged);'],
  ['      exitToFirstAckMs:r.ExitToFirstAckUS/1000,',
   '      emptyAtReady:r.EmptyAtReady,deferredMs:r.DeferredUS/1000,exitToFirstAckMs:r.ExitToFirstAckUS/1000,'],
]){
  if(source.split(a).length!==2)throw Error('Missing score hook: '+a);
  source=source.replace(a,b);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
