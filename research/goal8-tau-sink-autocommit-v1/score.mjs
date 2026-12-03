import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
function read(name){
  try{return readFileSync(join(dir,name),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(dir,name+'.gz'))).toString();
  }
}
const guards=read('cuts.txt');
for(const n of ['GuardedAutocommitReplay','FastAckAcrossObserverDeath/read',
  'FastAckAcrossObserverDeath/committed','DurableAckAcrossObserverDeath/read',
  'DurableAckAcrossObserverDeath/staged','DurableAckAcrossObserverDeath/committed','ReplayFromTwoOpenLedgers'])
  assert.ok(guards.includes('--- PASS: Test'+n+' ('),n);
assert.equal(guards.match(/exactly one local acknowledgement after restart/g)?.length,5);
const arms=['fixed','autocommit','cached'];
const p=(xs,level)=>xs.length?xs.sort((a,b)=>a-b)[Math.ceil(xs.length*level)-1]:null;
const seed=block=>(0xec878100+Math.imul(block,0x9e3779b9))>>>0;
function lag(block,i,world){
  let x=(seed(block)+Math.imul(i,0x85ebca6b))>>>0;
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  x=(x^(x>>>16))>>>0;
  if(x%8===0)return 0;
  const band=(x>>>4)%10;
  const start=i%2===0?(band<6?14:band<8?28:39):(band<5?8:band<8?25:37);
  return start+(x>>>10)%5+(world==='delayed'?7+(x>>>16)%4:0);
}
function summarize(filename,blocks){
  const raw=read(filename);
  assert.match(raw,/^PASS$/m);
  const items=tag=>[...raw.matchAll(new RegExp(tag+' (\\{[^\\n]+\\})','g'))].map(m=>JSON.parse(m[1]));
  const reports=items('RESULT'),traces=items('DETAIL');
  assert.equal(reports.length,blocks*6);
  assert.equal(traces.length,reports.length);
  const expected=Array.from({length:blocks},(_,block)=>['stable','delayed'].flatMap(world=>
    arms.map((_,i)=>[block,world,arms[(i+block)%3]]))).flat();
  assert.deepEqual(reports.map(r=>[r.block,r.world,r.arm]),expected);
  return Array.from({length:blocks},(_,block)=>['stable','delayed'].map(world=>{
    const find=(list,arm)=>{
      const rows=list.filter(x=>x.block===block&&x.world===world&&x.arm===arm);
      assert.equal(rows.length,1);
      return rows[0];
    };
    const measured={};
    for(const arm of arms){
      const r=find(reports,arm),d=find(traces,arm);
      assert.equal(r.issued,64);
      assert.equal(r.recallOffers,205);
      assert.equal(r.recoveredRecall,205);
      assert.equal(r.wrong+r.errors+r.queued,0);
      assert.ok(r.accepted>0);
      assert.equal(r.completed,r.accepted);
      assert.equal(r.sinkProbes.length,r.checks);
      const elapsed=[],acks=[],misses=[],writes=[];
      let marked=0,timely=0,returned=0;
      for(const [i,row] of d.publication.entries()){
        assert.equal(r.paired[i],0);
        const due=lag(block,i,world),observed=r.observation[i],deadline=(12*i+60)*1e6;
        if(!due){assert.equal(row.end+observed+r.boundaries[i],0);continue;}
        assert.equal(row.offer,(12*i+due)*1e6);
        assert.ok(row.offer<=r.arrived[i]&&r.arrived[i]<=row.start&&row.start<=row.end);
        assert.ok(r.boundaries[i]>0);
        marked++;
        if(observed>0&&observed<=deadline)timely++;
        if(row.end<=deadline)returned++;
        writes.push((row.end-row.offer)/1e6);
      }
      assert.equal(r.stored,marked);
      assert.equal(r.recoveredResult,marked);
      assert.equal(r.found-r.afterDeadline,timely);
      assert.equal(r.stored-r.returnsLate,returned);
      const seen=new Set();
      for(const row of r.sinkProbes){
        assert.ok(Number.isInteger(row.Index)&&row.Index>=0&&row.Index<64&&row.Duration>0);
        elapsed.push(row.Duration/1e6);
        if(row.Ack){
          assert.ok(row.AckNS>0&&row.AckNS<=row.Duration&&!seen.has(row.Index));
          seen.add(row.Index);
          acks.push(row.AckNS/1e6);
        }else{
          assert.equal(row.AckNS,0);
          misses.push(row.Duration/1e6);
        }
      }
      assert.equal(acks.length,r.acks);
      assert.deepEqual([...seen].sort((a,b)=>a-b),r.observation.flatMap((t,i)=>t>0?[i]:[]));
      const recalls=d.recall.map(x=>(x.end-x.offer)/1e6);
      assert.equal(r.recallP99MS,p(recalls,.99));
      assert.equal(r.recallLate,recalls.filter(x=>x>=100).length);
      measured[arm]={marked,timely,returned,checks:r.checks,ackP95:p(acks,.95),
        probeP95:p(elapsed,.95),missP95:p(misses,.95),publicationP95:p(writes,.95),
        recallP99:r.recallP99MS,recallLate:r.recallLate,audits:r.completed};
    }
    const {fixed,autocommit,cached}=measured;
    const gates={
      ack:cached.ackP95!==null&&fixed.ackP95!==null&&cached.ackP95<=.9*fixed.ackP95,
      deadlines:[fixed,autocommit].every(x=>cached.timely>=x.timely&&cached.recallLate<=x.recallLate),
      tails:[fixed,autocommit].every(x=>cached.probeP95<=1.05*x.probeP95&&cached.recallP99<=1.05*x.recallP99)
    };
    return {block,world,measured,gates,pass:Object.values(gates).every(Boolean)};
  })).flat();
}
const ordinary=summarize('ordinary.txt',4),race=summarize('race.txt',1);
console.log(JSON.stringify({ordinary,race,promote:ordinary.every(r=>r.pass)},null,2));
