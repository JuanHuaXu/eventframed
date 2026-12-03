import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.argv[2]??here;
const seeds=[3934265699,2552473779];
const arms=['group-fixed','group-fixed-backup','group-fixed-serial-backup'];
const tag='WATER_LOAD ';
const restartTag='SERIAL_TIMED_RESTART ';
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
one("const arms=['single','group','single-backup','group-backup'];",`const arms=${JSON.stringify(arms)};`);
one("tag='CAPTURE_GROUP '",`tag='${tag}'`);
one('const offers=','const shortOffers=');
one('assert.equal(r.rotations.length,3);',`const blocks=r.arrival==='mixed'?4:1;
    assert.equal(r.rotations.length,blocks*10);
    const offers=Array.from({length:blocks},(_,i)=>shortOffers.map(at=>at+i*6e9)).flat();`);
one('assert.equal(xs.length,n);','assert.equal(xs.length,n*blocks);');
one("['steady/108761','steady/699281','burst/108761','burst/699281']",JSON.stringify(seeds.map(s=>'mixed/'+s)));
one("['burst/108761']", "['burst/414197']");
const cut=src.indexOf('\nconst gates=');
assert.ok(cut>0);
src=src.slice(0,cut)+'\nconsole.log(JSON.stringify({ordinary,race}));';
const base=JSON.parse(execFileSync(process.execPath,['--input-type=module','-',dir],{input:src,encoding:'utf8'}));
const p95=xs=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(.95*xs.length)-1]:null;
function detail(k){
  const out={};
  for(const line of read(k).split('\n').filter(l=>l.startsWith(tag))){
    const r=JSON.parse(line.slice(tag.length)),id=r.arrival+'/'+r.seed;
    for(const [op,n] of [['capture',240],['recall',600],['audit',72]])for(const [i,x] of r[op].entries()){
      const block=Math.floor(i/n),j=i%n;
      const burst=r.arrival==='burst'||(block+(r.seed===seeds[1]?1:0))%2===1;
      const at=op==='audit'?Math.floor(j/3)*250+3
        :op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
        :(burst?Math.floor(j/10)*100+j%10*2:j*10)+1;
      assert.equal(x.offer,block*6e9+at*1e6,'offered workload mismatch');
    }
    const work=r.compaction,published=work.filter(w=>w.Status==='published').length;
    assert.equal(r.compaction_requests,Math.floor(r.rotations.length/4));
    assert.equal(work.length+r.compaction_drops,r.compaction_requests);
    assert.ok(published>0,'missing fixed compaction');
    assert.equal(r.parts_after_drain.Shape.Frozen,r.rotations.length-3*published);
    assert.equal(r.parts_after_drain.Shape.Pending,false);
    const backups=r.backups??[];
    assert.ok(backups.every(b=>!('seal_trace' in b)),'file phase trace present on untouched arm');
    const sealed=backups.filter(b=>b.status==='sealed');
    assert.ok(sealed.every(b=>b.restore_alloc>0&&b.seal>=b.staged));
    assert.equal(sealed.length,r.parts_after_drain.Archives);
    (out[id]??={})[r.maintenance]={published,sealed:sealed.length,
      postCallbackP95:p95(sealed.map(b=>b.done-b.seal)),
      backupP95:p95(sealed.map(b=>b.done-b.offer)),
      reopenNS:r.reopen_ns};
  }
  return out;
}
const cuts=['archive-unsealed','archive-sealed'];
function restarts(k){
  const text=read(k),out={};
  assert.ok(text.includes('--- PASS: TestResearchFrozenSyncCuts ('));
  assert.ok(text.includes('--- PASS: TestResearchSerialTimedRestart ('));
  assert.doesNotMatch(text,/DATA RACE/);
  const lines=text.split('\n').filter(l=>l.startsWith(restartTag));
  assert.equal(lines.length,8,'missing paired timed restart rows');
  for(const line of lines){
    const r=JSON.parse(line.slice(restartTag.length));
    assert.ok(seeds.includes(r.seed)&&cuts.includes(r.cut)&&(r.width===0||r.width===1));
    assert.ok(r.captures===257&&r.journals===16,'recovery count mismatch');
    assert.equal(r.archive_restored,r.cut==='archive-sealed','archive publication boundary mismatch');
    assert.ok(Number.isSafeInteger(r.open_ns)&&Number.isSafeInteger(r.ack_ns)&&r.ack_ns>=r.open_ns&&r.open_ns>0);
    const g=(out[r.seed]??={})[r.cut]??={};
    assert.ok(!g[r.width],'duplicate timed restart row');
    g[r.width]=r;
  }
  return out;
}
const restart={ordinary:restarts('control'),race:restarts('control-race')};
const restartGates=Object.fromEntries(Object.entries(restart.ordinary).map(([seed,pairs])=>[seed,
  Object.fromEntries(cuts.map(c=>{
    const [a,b]=[pairs[c][0],pairs[c][1]];
    return [c,{absolute:b.ack_ns<=1e8,relative:b.ack_ns<=1.05*a.ack_ns,
      joint:b.ack_ns<=Math.min(1e8,1.05*a.ack_ns)}];
  }))]));
const servingGates=Object.fromEntries(Object.entries(base.ordinary).map(([id,rows])=>{
  const [n,b,s]=arms.map(a=>rows[a]);
  const absolute=['capture','recall','audit'].every(k=>s[k].missed===0);
  const exact=s.restored===24&&b.restored===24;
  const within=ctrl=>['capture','recall'].every(k=>s[k].p99NS<=1.05*ctrl[k].p99NS);
  return [id,{absolute,exact,vsNoBackup:within(n),vsInterleaved:within(b),
    joint:absolute&&exact&&within(n)&&within(b)}];
}));
console.log(JSON.stringify({...base,detail:{ordinary:detail('ordinary'),race:detail('race')},
  restart,servingGates,restartGates},null,2));
