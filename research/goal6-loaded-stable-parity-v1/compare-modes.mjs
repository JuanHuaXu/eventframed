import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root=process.argv[2]??'.';
const rows=[];
for(const mode of ['stock','stable']){
  const {waves,pairs,passComponent,matchedCoverage,matchedUnderpowered}=JSON.parse(readFileSync(join(root,mode,'summary.json'),'utf8'));
  assert.equal(waves.length,16);
  assert.equal(pairs.length,8);
  for(const build of ['ordinary','race']){
    const w=waves.filter(x=>x.build===build);
    const p=pairs.filter(x=>x.build===build);
    const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
    const stats=Object.fromEntries(['Native','SQLite'].map(arm=>{
      const a=w.filter(x=>x.arm===arm);
      return [arm,{audits:sum(a,x=>x.timely),readyAudits:sum(a.filter(x=>x.ready),x=>x.timely),
        applied:sum(a,x=>x.applied),capture:sum(a,x=>x.capture.timely),recall:sum(a,x=>x.recall.timely),
        packed:sum(a,x=>x.packedTargets),wholeGates:a.filter(x=>x.pass).length}];
    }));
    const pairsStats=Object.fromEntries(['paired','identical','pairedTargetLoss','targetDelta'].map(k=>[k,sum(p,x=>x[k])]));
    const scope=Object.fromEntries(Object.keys(p[0].scope).map(k=>[k,sum(p,x=>x.scope[k])]));
    assert.equal(pairsStats.paired,scope.samePrefix+scope.mismatchedPrefix);
    assert.equal(scope.samePrefix,scope.matched+scope.mismatchedRuntime+scope.mismatchedOther);
    rows.push({mode,build,stats,pairsStats,scope,
      passComponent:build==='ordinary'?passComponent:null,
      matchedCoverage:build==='ordinary'?matchedCoverage:scope.matched/400,
      matchedUnderpowered:build==='ordinary'?matchedUnderpowered:scope.matched<200});
  }
}
console.log(JSON.stringify(rows,null,2));
