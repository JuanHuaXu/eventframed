import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const sum=xs=>xs.reduce((a,b)=>a+b,0), ms=ns=>ns/1e6;
const at=s=>{
  const m=s.match(/^(.*?)(?:\.(\d+))?Z$/);
  assert(m,s);
  return BigInt(Date.parse(m[1]+'Z'))*1000000n+BigInt((m[2]??'').padEnd(9,'0').slice(0,9));
};
function parts(rows,names){
  const out={n:rows.length,closed:sum(rows.map(v=>v.items??0))};
  names.forEach((name,i)=>{out[name]=ms(sum(rows.map(v=>v.times[i])));});
  if(out.n)out.meanMs=out.total/out.n;
  return out;
}
function wave(w,publish,sweep,reclaim,pair){
  const start=at(w.ReadyWall),end=start+2475000000n;
  const select=xs=>xs.filter(x=>x.time>=start&&x.time<end);
  const p=select(publish),s=select(sweep),r=select(reclaim),d=select(pair).filter(x=>x.label==='complete'&&x.times[3]>0);
  assert(s.length&&r.length&&d.length&&p.some(x=>x.label==='seal-publish')&&p.some(x=>x.label==='capture'));
  for(const x of [...p,...s])assert(x.times[5]>=sum(x.times.slice(0,5)));
  const labels=['capture','seal-publish','compact-publish','fuse-publish','startup'];
  return {
    publish:Object.fromEntries(labels.map(label=>[label,parts(p.filter(x=>x.label===label),['queue','pin','newRuntime','bind','unused','total'])])),
    sweep:parts(s,['routeLock','scan','earlyRelease','runtimeClose','finalRelease','total']),
    reclaim:{...parts(r,['sweep','attempt','backoff','total']),rows:sum(r.map(v=>v.items))},
    nativeDelete:{...parts(d,['ownerWait','manifest','digest','native','storageCommit','sqlMarker','total']),
      rows:sum(d.map(v=>v.items))},
  };
}
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert(/^PASS$/m.test(log)&&!/WARNING: DATA RACE/.test(log));
  const seen=[];
  let pub=[],sw=[],rec=[],pairs=[];
  for(const line of log.split('\n')){
    const profile=line.match(/LAB_(PUBLISH|SWEEP)_ATTR (\d+) (\S+) (\d+)((?: \d+){6})$/);
    if(profile){
      const row={time:BigInt(profile[2]),label:profile[3],items:+profile[4],times:profile[5].trim().split(' ').map(Number)};
      (profile[1]==='PUBLISH'?pub:sw).push(row);
    }
    const r=line.match(/LAB_RESUMED_RECLAIM (\d+) \d+ (\d+) \d+((?: \d+){4})$/);
    if(r)rec.push({time:BigInt(r[1]),items:+r[2],times:r[3].trim().split(' ').map(Number)});
    const p=line.match(/LAB_RESUMED_PAIR (\d+) \d+ (\d+) (\w+)((?: \d+){7})$/);
    if(p)pairs.push({time:BigInt(p[1]),items:+p[2],label:p[3],times:p[4].trim().split(' ').map(Number)});
    const m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]);
    seen.push(First.Arm);
    console.log(JSON.stringify({build,arm:First.Arm,first:wave(First,pub,sw,rec,pairs),resumed:wave(Resumed,pub,sw,rec,pairs)}));
    pub=[];sw=[];rec=[];pairs=[];
  }
  assert.deepEqual(seen,['control','pipeline','pipeline','control']);
}
