import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const here = fileURLToPath(new URL('.', import.meta.url));
const dir = process.argv[2] ?? here;
const arms = [
  'group-fixed-backup','group-high-small-traced-backup','group-high-small-backup','group-fixed-traced-backup',
];
const phase = [
  'peerSync','peerHash','activeSync','activeHash','frozenClone','frozenSync',
  'frozenDirectorySync','shapeChecks','publish','rootSync',
];
const tag = 'WATER_LOAD ';
function read(k) {
  try { return readFileSync(join(dir,k+'.txt'),'utf8'); }
  catch(e) {
    if(e.code!=='ENOENT') throw e;
    return gunzipSync(readFileSync(join(dir,k+'.txt.gz'))).toString('utf8');
  }
}
let baseSource = readFileSync(join(here,'../goal8-capture-group-paired-load-v1/score.mjs'),'utf8');
function one(a,b) {
  assert.equal(baseSource.split(a).length,2,a);
  baseSource=baseSource.replace(a,()=>b);
}
one("const arms=['single','group','single-backup','group-backup'];",`const ordinaryArms=${JSON.stringify(arms)};`);
one("const raw=read(k),tag='CAPTURE_GROUP ',groups={};",`const raw=read(k),tag='${tag}',groups={};
  const arms=k==='race'?['group-fixed-backup','group-fixed-traced-backup']:ordinaryArms;`);
one('const offers=', 'const shortOffers=');
one('assert.equal(r.rotations.length,3);',`const blocks=r.arrival==='mixed'?4:1;
    assert.equal(r.rotations.length,blocks*10);
    const offers=Array.from({length:blocks},(_,i)=>shortOffers.map(at=>at+i*6e9)).flat();`);
one('assert.equal(xs.length,n);','assert.equal(xs.length,n*blocks);');
one("['steady/108761','steady/699281','burst/108761','burst/699281']", "['mixed/414197','mixed/786433']");
one("['burst/108761']", "['burst/414197']");
const cut = baseSource.indexOf('\nconst gates=');
assert.ok(cut > 0);
baseSource = baseSource.slice(0,cut)+'\nconsole.log(JSON.stringify({ordinary,race}));';
const base = JSON.parse(execFileSync(process.execPath,['--input-type=module','-',dir],{input:baseSource,encoding:'utf8'}));
for(const k of ['control','control-race']){
  assert.match(read(k),/--- PASS: TestResearchMergeWindow \(/);
  assert.match(read(k),/--- PASS: TestResearchMergeWindowCuts \(/);
}
const sum = xs => xs.reduce((a,b)=>a+b,0);
const pct = (xs,q) => xs.length ? xs.slice().sort((a,b)=>a-b)[Math.ceil(q*xs.length)-1] : null;
const nonnegative = n => Number.isSafeInteger(n)&&n>=0;
function decompose(r) {
  const traced=r.maintenance.includes('-traced-');
  const xs=[];
  const p95=xs=>pct(xs,.95);
  for(const b of r.backups){
    if(!traced) assert.ok(!('seal_trace' in b),'trace leaked to control');
    if(b.status!=='sealed') continue;
    assert.ok(b.began<=b.staged&&b.staged<=b.seal&&b.seal<=b.done);
    assert.ok(b.restore_alloc>0,'missing offline restore measurement');
    const elapsed=b.done-b.seal;
    if(!traced){xs.push({elapsed});continue;}
    const p=b.seal_trace;
    assert.ok(p,'missing successful seal trace');
    assert.ok(nonnegative(p.TotalNS)&&p.TotalNS>0&&p.TotalNS<=elapsed,'trace exceeds post-callback interval');
    assert.ok(nonnegative(p.Parts)&&p.Parts<=31);
    assert.ok(nonnegative(p.FrozenBytes)&&(p.Parts>0)===(p.FrozenBytes>0));
    assert.ok(p.PhaseNS.length===phase.length&&p.PhaseNS.every(nonnegative));
    assert.ok(sum(p.PhaseNS)<=p.TotalNS,'overlapping measured phase durations');
    assert.ok(p.Parts===0 ? p.PhaseNS[4]+p.PhaseNS[5]===0 : p.PhaseNS[4]>0&&p.PhaseNS[5]>0);
    assert.ok([0,1,2,3,6,7,8,9].every(i=>p.PhaseNS[i]>0),'missing required seal phase');
    xs.push({elapsed, ...p, unassigned:p.TotalNS-sum(p.PhaseNS), outside:elapsed-p.TotalNS});
  }
  const n=xs.length;
  const out={n,postCallbackP95:p95(xs.map(x=>x.elapsed))};
  if(traced&&n){
    const tail=xs.slice().sort((a,b)=>b.elapsed-a.elapsed).slice(0,5);
    const totals=sample=>Object.fromEntries(phase.map((p,i)=>[p,sum(sample.map(x=>x.PhaseNS[i]))]));
    Object.assign(out,{
      p95:Object.fromEntries(phase.map((p,i)=>[p,p95(xs.map(x=>x.PhaseNS[i]))])),
      totals:totals(xs),tailN:tail.length,tail:totals(tail),
      totalNS:sum(xs.map(x=>x.TotalNS)),postCallbackNS:sum(xs.map(x=>x.elapsed)),
      unassignedNS:sum(xs.map(x=>x.unassigned)),outsideNS:sum(xs.map(x=>x.outside)),
      frozenPartsMedian:pct(xs.map(x=>x.Parts),.5),frozenPartsMax:Math.max(...xs.map(x=>x.Parts)),
      frozenBytesMedian:pct(xs.map(x=>x.FrozenBytes),.5),
    });
  }
  return out;
}
function detail(k){
  const out={};
  for(const line of read(k).split('\n').filter(l=>l.startsWith(tag))){
    const r=JSON.parse(line.slice(tag.length)), id=r.arrival+'/'+r.seed;
    const g=out[id]??={};
    assert.ok(!g[r.maintenance]);
    for(const [op,n] of [['capture',240],['recall',600],['audit',72]]){
      for(const [i,x] of r[op].entries()){
        const block=Math.floor(i/n),j=i%n,t=block*6e9;
        const burst=r.arrival==='burst'||(block+(r.seed===786433?1:0))%2===1;
        const at=op==='audit' ? Math.floor(j/3)*250+3
          :op==='capture' ? (burst?Math.floor(j/4)*100+j%4*2:j*25)
          :(burst?Math.floor(j/10)*100+j%10*2:j*10)+1;
        assert.equal(x.offer,t+at*1e6,'offered workload mismatch');
      }
    }
    const work=r.compaction??[];
    const fixed=r.maintenance.startsWith('group-fixed');
    assert.equal(work.length+r.compaction_drops,r.compaction_requests);
    assert.ok(r.compaction_requests>=0&&r.compaction_requests<=r.rotations.length);
    if(fixed) assert.equal(r.compaction_requests,r.rotations.length/4|0);
    assert.ok(work.filter(w=>w.Status==='published').length>0);
    if(!fixed) assert.ok(work.some(w=>w.Frozen>=27&&w.Status==='published'));
    g[r.maintenance]={...decompose(r),
      published:work.filter(w=>w.Status==='published').length,buildNS:sum(work.map(w=>w.Compact.Build))};
  }
  return out;
}
const overhead=Object.fromEntries(Object.entries(base.ordinary).map(([id,rows])=>[id,Object.fromEntries(
  ['group-fixed','group-high-small'].map(prefix=>{
    const off=rows[prefix+'-backup'], on=rows[prefix+'-traced-backup'];
    const comparable={};
    for(const op of ['capture','recall','audit']){
      comparable[op]=on[op].missed<=off[op].missed&&on[op].p99NS<=1.05*off[op].p99NS;
    }
    const exactTimely=off.restored===24&&on.restored===24;
    return [prefix,{exactTimely,...comparable,pass:exactTimely&&Object.values(comparable).every(Boolean)}];
  }))]));
console.log(JSON.stringify({...base,phases:{ordinary:detail('ordinary'),race:detail('race')},overhead},null,2));
