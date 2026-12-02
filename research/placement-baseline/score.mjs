import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
for(const [build,arms] of [['ordinary',['multiway','warm','warm','multiway']],['race',['multiway','warm']]]){
 const s=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
 assert(/^PASS$/m.test(s)&&!/WARNING: DATA RACE/.test(s)&&s.includes('PRISTINE_GUARD missing=config=digest=rejected valid=accepted'));
 let trace=[], seen=[];
 for(const l of s.split('\n')){
  if(/PRESSURE_TRACE|RESTART_TRACE/.test(l))trace.push(l);
  const m=l.match(/PLACEMENT_RESTART_LOAD (.+)/);
  if(!m)continue;
  const x=JSON.parse(m[1]);seen.push(x.Arm);
  const hit=trace.filter(l=>l.includes('LAB_IMAGE_HANDOFF hit '));
  const cold=trace.filter(l=>l.includes('LAB_IMAGE_BUILD '));
  if(x.Arm==='warm'){assert.equal(hit.length,1);assert.equal(cold.length,0);}
  else {assert.equal(hit.length,0);assert.equal(cold.length,1);}
  assert.deepEqual(x.Writes.map(w=>w.Index),Array.from({length:96},(_,i)=>i));
  assert.deepEqual(x.Samples.map(w=>w.Index),Array.from({length:400},(_,i)=>i));
  assert(x.Samples.filter(w=>w.Status===200).every(w=>w.Valid));
  const writes=x.Writes.filter(w=>w.Status===200);
  assert(writes.every(w=>w.Ack));
  assert.equal(x.RetiredWrites,writes.length);
  assert.equal(x.DuplicateWrites,writes.length);
  const stage=trace.flatMap(l=>{const m=l.match(/PRESSURE_TRACE \S+ (\{.*\})$/);return m?[JSON.parse(m[1])]:[];})
   .find(e=>e.msg==='placement step sample'&&e.rows>0&&e.revision===5);
  assert(stage);
  const recall=x.Samples.filter(w=>w.Valid&&w.ElapsedUS<100000).length;
  const capture=writes.filter(w=>w.ElapsedUS<100000).length;
  console.log(JSON.stringify({build,arm:x.Arm,recall,capture,acked:writes.length,early:x.Writes.slice(0,6).map(w=>[w.Status,w.ElapsedUS/1000]),
   exitToReady:x.ExitToReadyUS/1000,unready:x.UnreadyToReadyUS/1000,firstSeal:stage.us.seal/1000,
   template:hit.concat(cold).map(l=>l.split('LAB_IMAGE_')[1]),
   catchup:x.CatchupImages,pass:recall>=396&&capture===96&&x.CatchupImages<=8}));
  trace=[];
 }
 assert.deepEqual(seen,arms);
}
