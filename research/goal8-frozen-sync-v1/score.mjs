import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.argv[2]??here;
const prefixes=['group-fixed','group-high-small'];
const serial=['-backup','-serial-backup','-parallel-backup'];
const arms=prefixes.flatMap(p=>serial.map(s=>p+s));
const raceArms=serial.map(s=>prefixes[0]+s);
const tag='WATER_LOAD ';
function read(k){
  try{return readFileSync(join(dir,k+'.txt'),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(dir,k+'.txt.gz'))).toString('utf8');
  }
}
let src=readFileSync(join(here,'../goal8-capture-group-paired-load-v1/score.mjs'),'utf8');
function one(a,b){
  assert.equal(src.split(a).length,2,a);
  src=src.replace(a,()=>b);
}
one("const arms=['single','group','single-backup','group-backup'];",`const ordinaryArms=${JSON.stringify(arms)};`);
one("const raw=read(k),tag='CAPTURE_GROUP ',groups={};",`const raw=read(k),tag='${tag}',groups={};
  const arms=k==='race'?${JSON.stringify(raceArms)}:ordinaryArms;`);
one('const offers=','const shortOffers=');
one('assert.equal(r.rotations.length,3);',`const blocks=r.arrival==='mixed'?4:1;
    assert.equal(r.rotations.length,blocks*10);
    const offers=Array.from({length:blocks},(_,i)=>shortOffers.map(at=>at+i*6e9)).flat();`);
one('assert.equal(xs.length,n);','assert.equal(xs.length,n*blocks);');
one("['steady/108761','steady/699281','burst/108761','burst/699281']", "['mixed/414197','mixed/786433']");
one("['burst/108761']", "['burst/414197']");
const cut=src.indexOf('\nconst gates=');
assert.ok(cut>0);
src=src.slice(0,cut)+'\nconsole.log(JSON.stringify({ordinary,race}));';
const base=JSON.parse(execFileSync(process.execPath,['--input-type=module','-',dir],{input:src,encoding:'utf8'}));
for(const k of ['control','control-race']){
  const text=read(k);
  for(const t of ['TestResearchFrozenSync/before-first-sync','TestResearchFrozenSync/failure-joins-started-pair',
    'TestResearchFrozenSync/directory-barrier-failure','TestResearchFrozenSync/reclaim-after-parallel-seal',
    'TestResearchFrozenSyncCuts/archive-unsealed','TestResearchFrozenSyncCuts/archive-sealed']){
    assert.ok(text.includes('--- PASS: '+t+' ('),'missing durability control '+t);
  }
}
const pct=(xs,q)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(q*xs.length)-1]:null;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
function schedule(r){
  for(const [op,n] of [['capture',240],['recall',600],['audit',72]])for(const [i,x] of r[op].entries()){
    const block=Math.floor(i/n),j=i%n,t=block*6e9;
    const burst=r.arrival==='burst'||(block+(r.seed===786433?1:0))%2===1;
    const at=op==='audit'?Math.floor(j/3)*250+3
      :op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
      :(burst?Math.floor(j/10)*100+j%10*2:j*10)+1;
    assert.equal(x.offer,t+at*1e6,'offered workload mismatch');
  }
}
function raw(k){
  const out={};
  for(const l of read(k).split('\n').filter(l=>l.startsWith(tag))){
    const r=JSON.parse(l.slice(tag.length)),id=r.arrival+'/'+r.seed;
    schedule(r);
    const work=r.compaction??[];
    const published=work.filter(w=>w.Status==='published').length;
    assert.equal(work.length+r.compaction_drops,r.compaction_requests);
    assert.equal(r.parts_after_drain.Shape.Frozen,r.rotations.length-3*published);
    assert.equal(r.parts_after_drain.Shape.Pending,false);
    const arm=r.maintenance,maxWidth=arm.includes('-parallel-')?2:1;
    const seals=r.backups.flatMap(b=>{
      if(b.status!=='sealed')return [];
      const tr=b.seal_trace,f=tr?.FrozenSync;
      assert.ok(f&&[f.Started,f.Completed,f.Peak,f.SumNS,f.WallNS,tr.Parts,tr.TotalNS].every(valid),'missing sync accounting');
      assert.ok(tr.Parts<=31);
      assert.equal(f.Started,tr.Parts,'missing required file sync');
      assert.equal(f.Completed,tr.Parts,'file sync joined without success');
      assert.ok(f.Peak<=maxWidth,'sync flight cap exceeded');
      if(tr.Parts>0){
        assert.ok(f.Peak>0&&f.SumNS>0&&f.WallNS>0);
        assert.ok(f.SumNS<=f.Peak*f.WallNS,'invalid sync clock accounting');
      }
      assert.ok(f.WallNS<=tr.TotalNS&&tr.TotalNS<=b.done-b.seal);
      assert.ok(b.restore_alloc>0&&b.seal>=b.staged);
      return [{offer:b.offer,parts:tr.Parts,...f,postNS:b.done-b.seal,traceNS:tr.TotalNS}];
    });
    assert.equal(r.parts_after_drain.Archives,seals.length);
    if(maxWidth===2)assert.ok(seals.some(s=>s.Peak===2),'paired replay did not overlap file syncs');
    (out[id]??={})[arm]={
      seals,published,reopenNS:r.reopen_ns,
      peak:Math.max(...seals.map(s=>s.Peak)),
      partsSum:seals.reduce((a,b)=>a+b.parts,0),
      wallP95:pct(seals.map(s=>s.WallNS),.95),
      sumP95:pct(seals.map(s=>s.SumNS),.95),
      postP95:pct(seals.map(s=>s.postNS),.95),
    };
  }
  return out;
}
const sync={ordinary:raw('ordinary'),race:raw('race')};
const gates=Object.fromEntries(Object.entries(base.ordinary).map(([id,rows])=>[id,Object.fromEntries(prefixes.map(p=>{
  const [a,b,c]=serial.map(s=>p+s);
  const absolute=['capture','recall','audit'].every(k=>rows[c][k].missed===0);
  const allRestore=[a,b,c].every(arm=>rows[arm].restored===24);
  const meets=arm=>['capture','recall'].every(k=>rows[c][k].p99NS<=1.05*rows[arm][k].p99NS);
  const sa=sync.ordinary[id][b].seals,sb=sync.ordinary[id][c].seals;
  const matched=sa.flatMap(x=>{
    const y=sb.find(y=>x.offer===y.offer&&x.parts===y.parts);
    return y?[[x.WallNS,y.WallNS]]:[];
  });
  const wallP95=col=>pct(matched.map(row=>row[col]),.95);
  return [p,{absolute,allRestore,vsInterleave:meets(a),vsSerial:meets(b),
    joint:absolute&&allRestore&&meets(a)&&meets(b),
    equalPartsMatches:matched.length,serialWallP95:wallP95(0),parallelWallP95:wallP95(1)}];
}))]));
console.log(JSON.stringify({...base,sync,gates},null,2));
