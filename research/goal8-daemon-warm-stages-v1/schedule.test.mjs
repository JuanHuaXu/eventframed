import assert from 'node:assert/strict';
import test from 'node:test';
import {partition,traceVerdict} from './schedule.mjs';

function sample(){
  return [{ID:'audit-014',Code:200,Offer:0,Done:24_000},
    {ID:'audit-014',Invalid:false,JournalSpans:2,Pauses:1,Admission:4_000,Writer:50,Stripe:50,
      Queue:400,Commit:500,Lookup:600,Witness:100,
      Server:{Attempts:1,PinCalls:1,PinBuilds:0,PublishedBinds:1,PinLookup:20,PinScan:400,PinDecode:600,
        Binding:100,Search:1300,Certificates:300,Posteriors:400,ResidualFetch:900,Model:2500,
        Delta:300,Rank:600,Receipt:8000,Pack:150,Service:15000,HTTP:18000}}];
}
test('separates admission pauses from the committed insert',()=>{
  const x=partition(...sample());
  assert.equal(x.warm,true);
  assert.deepEqual([x.phase.admission,x.phase.journalCommit,x.phase.modelOther,x.phase.receiptOther],[4000,500,900,2300]);
  const bad=sample();bad[1].Admission=8000;
  assert.throws(()=>partition(...bad),/overlap/);
});
test('an attribution lead requires non-harm, close timing and readiness',()=>{
  const make=()=>({service:Object.fromEntries(['capture','recall','audit'].map(k=>[k,{late:1,p99NS:20e6}])),
    worker:{timely:100,failed:0},stages:{charged:{readiness:true},tail:{n:12,median:{admission:3e6},largest:{admission:9}}}});
  const a=make(),b=make();
  assert.equal(traceVerdict(a,b).qualified,true);
  b.service.audit.p99NS=18e6;
  assert.equal(traceVerdict(a,b).nonHarm,true);
  assert.equal(traceVerdict(a,b).qualified,false);
  b.service.audit.p99NS=20e6;b.stages.charged.readiness=false;
  assert.equal(traceVerdict(a,b).qualified,false);
});
