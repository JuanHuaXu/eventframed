import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
await import('../goal8-archive-handler-load-v1/score.mjs');

const keys=['prepare','nomination','rank','journal','packAudit','pin'];
const nested=['nativeSearch','journalMarshal','journalOwnerWait','journalInsert'];
const quantile=(xs,p)=>xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(xs.length*p)-1]/1000:null;
function describe(samples){
  if(!samples.length)return {n:0};
  const top=['queue',...keys,'handlerOther'];
  const dominant=Object.fromEntries(top.map(k=>[k,0]));
  const rows=samples.map(r=>{
    assert(r.TotalUS>=r.QueueUS&&r.QueueUS>=-30);
    const d={queue:Math.max(0,r.QueueUS),...Object.fromEntries([...keys,...nested].map(k=>[k,r.Parts[k]??0]))};
    const residual=r.TotalUS-d.queue-keys.reduce((sum,k)=>sum+d[k],0);
    assert(residual>=-30,'top-level trace overran its request');
    d.handlerOther=Math.max(0,residual);
    assert(d.nativeSearch<=d.nomination+30);
    assert(d.journalMarshal+d.journalInsert+d.journalOwnerWait<=d.journal+30);
    const winner=top.reduce((a,b)=>d[a]>=d[b]?a:b);
    dominant[winner]++;
    return d;
  });
  return {n:samples.length,totalP95Ms:quantile(samples.map(r=>r.TotalUS),.95),dominant,
    p50Ms:Object.fromEntries([...top,...nested].map(k=>[k,quantile(rows.map(x=>x[k]),.5)])),
    p95Ms:Object.fromEntries([...top,...nested].map(k=>[k,quantile(rows.map(x=>x[k]),.95)]))};
}
function audit(r){
  for(const t of [r.OfferedAuditTicks,r.FinalAuditTicks])assert.equal(t.Blocked+t.Eligible,t.Pending);
  assert.equal(r.FinalAuditTicks.Started,r.Audit.enqueued_total);
  assert(r.OfferedAuditTicks.Started<=r.FinalAuditTicks.Started);
  return {offered:r.OfferedAuditTicks,final:r.FinalAuditTicks};
}
for(const build of ['ordinary','race']){
  const text=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  for(const match of text.matchAll(/HANDLER_LOAD_RESULT (.+)$/gm)){
    const run=JSON.parse(match[1]);
    for(const [wave,r] of [['first',run.First],['resumed',run.Resumed]]){
      assert.equal(r.Profiles.length+r.RecallBusy,400);
      assert.equal(r.Profiles.filter(x=>x.Result==='conflict').length,r.Conflicts);
      const reached=r.Profiles.filter(x=>x.Result==='packet');
      assert.equal(reached.length,r.RecallUS.length);
      const late=reached.filter(x=>x.TotalUS>=100000);
      console.log(JSON.stringify({kind:'profile',build,mode:run.Mode,wave,busy:r.RecallBusy,
        audits:audit(r),lateHistory:describe(late.filter(x=>!x.Live)),lateLive:describe(late.filter(x=>x.Live)),
        allPackets:describe(reached),conflicts:describe(r.Profiles.filter(x=>x.Result==='conflict'))}));
    }
  }
}
