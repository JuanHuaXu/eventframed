import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const tag='DAEMON_WAVE ';
const counts={capture:240,recall:600,audit:72,rotate:10,backup:6};
const targets={capture:1e8,recall:1e8,audit:2e7,rotate:1e8,backup:15e8};
const policies=['off','interleave','serial'];
const seeds=[208593690,1469792172];
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString('utf8');}
assert.match(raw,/--- PASS: TestResearchDaemonContract \(/);
const rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,6);
const waves={};
function expected(op,i){
  const block=Math.floor(i/counts[op]),j=i%counts[op],burst=block%2===1;
  const time=op==='audit'?Math.floor(j/3)*250+3
    :op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
    :op==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
    :op==='rotate'?j*500+495:[805,1205,2405,2805,4005,4405][j];
  return (block*6000+time)*1e6;
}
for(const [i,r] of rows.entries()){
  const group=Math.floor(i/3),p=i%3;
  assert.equal(r.Seed,seeds[group]);
  assert.equal(r.Policy,policies[group===0?p:2-p]);
  assert.ok(r.Background.enabled);
  assert.ok(r.ReadyNS>0&&r.FreshNS>=r.ReadyNS);
  const out={readyNS:r.ReadyNS,freshNS:r.FreshNS,refusals:r.Refusals,replayed:r.Replayed,
    journals:r.LiveJournals,archivedJournalChecks:r.ArchivedJournalChecks,archives:r.Archives,background:r.Background};
  const valid=new Set(Object.keys(counts));
  assert.ok(r.Offers.every(x=>valid.has(x.Op)&&x.Error===''));
  for(const [op,n] of Object.entries(counts)){
    const ops=r.Offers.filter(x=>x.Op===op);
    assert.equal(ops.length,op==='backup'&&r.Policy==='off'?0:n*4);
    if(!ops.length)continue;
    const times=ops.map((x,i)=>{
      assert.equal(x.Offer,expected(op,i),'retimed offer');
      assert.equal(x.ID,op+'-'+String(i).padStart(3,'0'));
      assert.ok(x.Start>=x.Offer&&x.Done>=x.Start,'impossible client clock');
      if(x.Code===200&&(op==='recall'||op==='audit'))assert.ok(x.Journal,'acknowledged audit/recall lost journal ID');
      return x.Done-x.Offer;
    }).sort((a,b)=>a-b);
    out[op]={offered:ops.length,ok:ops.filter(x=>x.Code===200).length,
      missed:ops.filter(x=>x.Code!==200||x.Done-x.Offer>targets[op]).length,
      p99NS:times[Math.ceil(.99*times.length)-1],p95NS:times[Math.ceil(.95*times.length)-1]};
  }
  assert.equal(r.Replayed,out.capture.ok,'missing acknowledged Capture replay');
  assert.equal(r.Archives,out.backup?.ok??0,'missing exact paired archive');
  assert.equal(r.Refusals,r.Policy==='off'?0:1,'missing explicit slot refusal');
  (waves[r.Seed]??={})[r.Policy]=out;
}
const gates=Object.fromEntries(Object.entries(waves).map(([seed,m])=>{
  const serial=m.serial,off=m.off,inter=m.interleave;
  const absolute=['capture','recall','audit'].every(k=>serial[k].missed===0);
  const relative=ctrl=>['capture','recall'].every(k=>serial[k].p99NS<=1.05*ctrl[k].p99NS);
  const exact=serial.archives===24&&serial.backup.missed===0&&serial.rotate.ok===40;
  const restart={absolute:serial.freshNS<=1e8,vsNoBackup:serial.freshNS<=1.05*off.freshNS,
    vsInterleaved:serial.freshNS<=1.05*inter.freshNS};
  return [seed,{absolute,exact,vsNoBackup:relative(off),vsInterleaved:relative(inter),
    serving: absolute&&exact&&relative(off)&&relative(inter),restart,
    backgroundCompleted:serial.background.completed_total}];
}));
console.log(JSON.stringify({waves,gates},null,2));
