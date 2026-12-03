import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.argv[2]??here;
const prior=process.argv[3]??join(here,'../goal8-capture-group-paired-load-v1/score.mjs');
let source=readFileSync(prior,'utf8');
function one(a,b){
  assert.equal(source.split(a).length,2,a);
  source=source.replace(a,()=>b);
}
one('const offers=','const shortOffers=');
one("tag='CAPTURE_GROUP '","tag='CAPTURE_SOAK '");
one('    assert.equal(r.rotations.length,3);',[
  "    const blocks=r.arrival==='mixed'?4:1;",
  '    const offers=Array.from({length:blocks},(_,i)=>shortOffers.map(at=>at+i*6e9)).flat();',
  '    assert.equal(r.rotations.length,3*blocks);',
].join('\n'));
one('assert.equal(xs.length,n);','assert.equal(xs.length,n*blocks);');
one('s.restored===6','s.restored===24');
one('      s.restored=0;','      s.restored=0;s.sealed=0;s.restoreBudget=[];');
one("        if(b.status==='sealed'){",[
  "        if(b.status==='sealed'){",
  '          s.sealed++;',
  '          if(b.restore_budget_rows!==undefined){',
  '            assert.ok(b.restore_budget_rows>2048||b.restore_budget_bytes>64*2**20);',
  '            assert.ok(!b.restore_ns&&!b.snapshot&&!b.journal_rows);',
  '            s.restoreBudget.push({offer:b.offer,rows:b.restore_budget_rows,bytes:b.restore_budget_bytes});',
  '            continue;',
  '          }',
].join('\n'));
one("['steady/108761','steady/699281','burst/108761','burst/699281']","['mixed/599881','mixed/149927']");
one("['burst/108761']","['burst/599881']");
const base=JSON.parse(execFileSync(process.execPath,['--input-type=module','-',dir],
  {input:source,encoding:'utf8'}));

function read(k){
  const f=join(dir,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
const p99=xs=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*.99)-1]:null;
const ops=[['capture',240,100e6],['recall',600,100e6],['audit',72,20e6]];
function phase(r,blocks){
  const out={};
  for(const [op,n,deadline] of ops){
    const xs=r[op].filter(x=>blocks.includes(Math.floor(x.offer/6e9)));
    assert.equal(xs.length,n*blocks.length);
    out[op]={p99NS:p99(xs.map(x=>x.done-x.offer)),
      missed:xs.filter(x=>x.status!==200||x.done-x.offer>deadline).length};
  }
  return out;
}
function expectedOffer(op,block,j,burst){
  const base=block*6e9;
  if(op==='audit')return base+Math.floor(j/3)*250e6+3e6;
  if(op==='capture')return base+(burst?Math.floor(j/4)*100+j%4*2:j*25)*1e6;
  return base+((burst?Math.floor(j/10)*100+j%10*2:j*10)+1)*1e6;
}
const perPhase={};
for(const l of read('ordinary').split('\n').filter(l=>l.startsWith('CAPTURE_SOAK '))){
  const r=JSON.parse(l.slice('CAPTURE_SOAK '.length));
  const startsBurst=r.seed===149927;
  const steady=startsBurst?[1,3]:[0,2], clustered=startsBurst?[0,2]:[1,3];
  for(const [op,n] of ops)for(const [i,x] of r[op].entries()){
    const block=Math.floor(i/n), j=i%n;
    assert.equal(x.offer,expectedOffer(op,block,j,clustered.includes(block)),op);
  }
  const g=perPhase[r.seed]??={};
  g[r.maintenance]={steady:phase(r,steady),clustered:phase(r,clustered),
    blocks:[0,1,2,3].map(i=>({arrival:steady.includes(i)?'steady':'clustered',...phase(r,[i])}))};
}
const ni=(x,b)=>x.capture.p99NS<=1.05*b.capture.p99NS&&x.recall.p99NS<=1.05*b.recall.p99NS;
const phaseGates={};
for(const [seed,g] of Object.entries(perPhase)){
  phaseGates[seed]={};
  for(const [arm,s] of Object.entries(g)){
    phaseGates[seed][arm]={};
    for(const k of ['steady','clustered']){
      const capOne=g[arm.endsWith('-backup')?'single-backup':'single'][k];
      const noBackup=g[arm.startsWith('group')?'group':'single'][k];
      phaseGates[seed][arm][k]={absolute:ops.every(([op])=>s[k][op].missed===0),
        vsCapOne:ni(s[k],capOne),vsNoBackup:ni(s[k],noBackup)};
    }
  }
}
function restart(name){
  const log=read(name),tag='TIMED_RESTART ';
  assert.ok(log.includes('--- PASS: TestResearchCaptureTimedRestart ('));
  const rows=log.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
  assert.deepEqual(rows.map(r=>[r.pair,r.cap]),[[0,1],[0,4],[1,4],[1,1],[2,1],[2,4]]);
  for(const r of rows){
    assert.ok(r.open_ns>0&&r.ack_ns>=r.open_ns);
    assert.equal(r.replayed,257);
    assert.equal(r.journals,16);
  }
  return rows;
}
const ordinaryRestart=restart('control'),raceRestart=restart('control-race');
const restartGates=[0,1,2].map(pair=>{
  const rows=ordinaryRestart.filter(r=>r.pair===pair);
  const one=rows.find(r=>r.cap===1),four=rows.find(r=>r.cap===4);
  return {pair,absolute:rows.every(r=>r.ack_ns<=100e6),relative:four.ack_ns<=1.05*one.ack_ns};
});
console.log(JSON.stringify({...base,perPhase,phaseGates,ordinaryRestart,raceRestart,restartGates},null,2));
