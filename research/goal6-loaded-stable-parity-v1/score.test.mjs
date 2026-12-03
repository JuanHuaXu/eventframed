import assert from 'node:assert/strict';
import {test} from 'node:test';
import {attribute,splitPut,splitNative,comparePair,comparePacked,compareScope} from './score.mjs';
import {queryCounts,probeTexts} from './query-hash.mjs';
const h=(Owner,Acquired,Released,Read=false)=>({Owner,Acquired,Released,Read});
test('the wait is partitioned without double-counting concurrent readers',()=>{
  assert.deepEqual(attribute({Asked:1,Acquired:10},[
    h('capture',0,4),h('journal',5,7,true),h('snapshot',6,8,true),
  ]),{capture:3,unattributed:3,journal:1,'journal+snapshot':1,snapshot:1});
});
test('exclusive owners cannot overlap other holders',()=>{
  assert.throws(()=>attribute({Asked:1,Acquired:10},[h('exclusive',0,4),h('reader',2,5,true)]));
});
test('the audit acquisition itself is not prior ownership',()=>{
  const self={...h('audit',5,9),Asked:1};
  assert.deepEqual(attribute(self,[self]),{unattributed:4});
});
test('Capture stages partition a clipped wait, not the full owner hold',()=>{
  const capture={...h('Put',0,9),Put:{N:8,At:[1,2,3,4,5,6,7,8]}};
  assert.deepEqual(attribute({Asked:5,Acquired:8},splitPut(capture)),
    {'Put:tx-stage':1,'Put:tx-tail':1,'Put:publish':1});
  assert.throws(()=>splitPut({...capture,Put:{N:8,At:[1,2,3,4,6,5,7,8]}}));
});
test('native stages must be entirely within the post-staging tail',()=>{
  const capture={...h('Put',0,100),Put:{N:8,At:[10,20,30,40,50,60,80,90],
    Native:{N:7,At:[61,62,63,64,76,77,78]}}};
  assert.deepEqual(attribute({Asked:63,Acquired:78},splitNative(capture)),
    {'Put:native-append':1,'Put:native-sync':12,'Put:native-apply':1,'Put:native-checkpoint':1});
  capture.Put.Native.At[6]=81;
  assert.throws(()=>splitNative(capture));
});
test('speed cannot compensate for a missed deadline or failed oracle',()=>{
  const c={capture:{p95:1e6},recall:{p95:1e6},preEnginePerCapture:100,applied:96,timely:88,packets:[],recovered:12};
  const t={...c,preEnginePerCapture:75,probes:{exact:24},timely:96,pass:true};
  assert(comparePair(t,c).combined);
  assert(comparePair(t,c).component);
  assert(!comparePair({...t,pass:false},c).combined);
  assert(!comparePair({...t,probes:{exact:23}},c).component);
  assert(!comparePair({...t,recall:{p95:4e6+1}},c).combined);
  assert(!comparePair({...t,recovered:11},c).component);
});
test('ordered packet parity, target loss, and offer loss are separate',()=>{
  const p=(Digest,Target)=>({Digest,Target});
  assert.deepEqual(comparePacked([p('a',false),p('',false),p('b',true)],[p('a',true),p('x',true),p('c',false)]),
    {paired:2,identical:1,targetDelta:-1,pairedTargetLoss:1});
});
test('fresh probes add distinct target buckets without the previous cancellation',()=>{
  const background=queryCounts('calibration review');
  const keys=probeTexts.map(p=>{
    const q=queryCounts(p);
    const changed=q.flatMap((v,i)=>v===background[i]?[]:[i]);
    assert.equal(changed.length,1);
    assert.equal(background[changed[0]],0);
    return changed[0];
  });
  assert.equal(new Set(keys).size,8);
});
test('equal counts do not imply equal outcome prefix, and prefix alone does not fix snapshot',()=>{
  const p={Digest:'a',Target:true,Prefix:'labels-a',Snapshot:{runtime_version:2,posterior_version:1}};
  const q={...p,Digest:'b',Target:false};
  assert.deepEqual(compareScope([q,{...q,Prefix:'labels-b'},{...q,Snapshot:{...q.Snapshot,runtime_version:3}}],
    [p,p,p]),{sameSnapshot:2,samePrefix:2,matched:1,matchingPackets:0,targetLoss:1,targetGain:0,
      mismatchedPrefix:1,mismatchedRuntime:1,mismatchedOther:0});
});
