import assert from 'node:assert/strict';
import {join} from 'node:path';
import {compare,fixtureRows,readLog,summarize} from './score.mjs';
const root=process.argv[2]??'.';
const out=[];
for(const build of ['ordinary','race']){
  const refLog=readLog(join(root,'stock'),build);
  summarize(refLog,build);
  const ref=fixtureRows(refLog);
  for(const mode of ['legacy','core']){
    const log=readLog(join(root,mode),build);
    summarize(log,build);
    const test=fixtureRows(log);
    const candidate=[],reference=[];
    for(const r of test){
      const m=ref.find(x=>x.Backend===r.Backend&&x.Reverse===r.Reverse&&x.Prefix===r.Prefix);
      assert(m);
      assert.deepEqual(r.Snapshot,m.Snapshot);
      assert.equal(r.Posterior,m.Posterior);
      assert.equal(r.Anchor,m.Anchor);
      candidate.push(...r.Probes.filter(x=>!x.Canonical));
      reference.push(...m.Probes.filter(x=>x.Canonical).map(x=>({...x,Canonical:false})));
    }
    out.push({build,mode,...compare(candidate,reference)});
  }
}
console.log(JSON.stringify(out,null,2));
