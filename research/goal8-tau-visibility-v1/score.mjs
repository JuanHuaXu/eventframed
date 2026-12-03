import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {reason} from './classify.mjs';
const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
function read(name){
  try{return readFileSync(join(dir,name),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(dir,name+'.gz'))).toString();
  }
}
const calibration=JSON.parse(read('calibration.json'));
const q=(xs,p)=>xs.length?xs.sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1]:null;
const arms=['fixed','forecast','fixed-trace','forecast-trace'];
function summarize(filename,blocks){
  const raw=read(filename);
  assert.match(raw,/^PASS$/m);
  const items=tag=>[...raw.matchAll(new RegExp(tag+' (\\{[^\\n]+\\})','g'))].map(m=>JSON.parse(m[1]));
  const reports=items('RESULT'),traces=items('DETAIL');
  assert.equal(reports.length,blocks*8);
  assert.equal(traces.length,reports.length);
  const expected=Array.from({length:blocks},(_,block)=>['stable','delayed'].flatMap(world=>
    [0,1,3,2].map(i=>[block,world,arms[(i+block)%4]]))).flat();
  assert.deepEqual(reports.map(r=>[r.block,r.world,r.arm]),expected);
  return Array.from({length:blocks},(_,block)=>['stable','delayed'].map(world=>{
    const find=(list,arm)=>{
      const z=list.filter(x=>x.block===block&&x.world===world&&x.arm===arm);
      assert.equal(z.length,1);
      return z[0];
    };
    const rows={};
    for(const arm of arms){
      const r=find(reports,arm),d=find(traces,arm),traced=arm.endsWith('-trace');
      const probes=Array.from({length:64},()=>[]);
      assert.equal(r.probes.length,traced?r.checks:0);
      assert.equal(r.recoveredRecall,205);
      assert.equal(r.recoveredResult,r.stored);
      assert.equal(r.wrong+r.errors+r.queued,0);
      assert.ok(r.accepted>0);
      assert.equal(r.completed,r.accepted);
      for(const p of r.probes){
        assert.ok(Number.isInteger(p.Index)&&p.Index>=0&&p.Index<64);
        const schedule=arm.startsWith('fixed')?[12,24,36,48,56]:calibration[p.Index%2].forecast.slots;
        assert.ok(schedule.includes(p.Offset-p.Index*12));
        assert.ok(p.Offset*1e6<=p.Start&&p.Start<=p.ReadStart&&p.ReadStart<=p.ReadEnd&&p.ReadEnd<=p.End);
        assert.equal(p.Found,p.Ack);
        probes[p.Index].push(p);
      }
      const reasons={storageNotVisible:0,ackAfterRead:0,noTimelySuccessfulLookup:0,unresolved:0};
      let missed=0,mark=0,earlyReturnsNotVisible=0;
      const writes=[],widths=[],lookupMissSlack=[];
      for(const [i,w] of d.publication.entries()){
        const [lo,hi]=r.windows[i],deadline=(12*i+60)*1e6,observed=r.observation[i];
        assert.equal(r.paired[i],0);
        if(traced){
          const actual=probes[i].map(p=>p.Offset-i*12);
          const expected=arm.startsWith('fixed')?[12,24,36,48,56]:calibration[i%2].forecast.slots;
          assert.deepEqual(actual,expected.slice(0,actual.length));
          assert.ok(actual.length>0);
          assert.equal(Boolean(observed),probes[i].at(-1).Ack);
          if(!observed)assert.equal(actual.length,expected.length);
        }else assert.equal(lo+hi,0);
        if(w.end===0){
          assert.equal(lo+hi+observed,0);
          continue;
        }
        mark++;
        writes.push((w.end-w.offer)/1e6);
        const late=!observed||observed>deadline;
        missed+=Number(late);
        if(!traced)continue;
        assert.ok(w.offer<=r.arrived[i]&&r.arrived[i]<=w.start&&w.start<=lo&&lo<=hi);
        for(const p of probes[i]){
          if(p.Found)assert.ok(p.ReadEnd>=lo);
          else assert.ok(p.ReadStart<=hi);
        }
        if(w.end<=deadline&&lo>deadline)earlyReturnsNotVisible++;
        widths.push((hi-lo)/1e6);
        if(late){
          const kind=reason([lo,hi],probes[i],deadline);
          reasons[kind]++;
          if(kind==='noTimelySuccessfulLookup')lookupMissSlack.push((deadline-hi)/1e6);
        }
      }
      assert.equal(d.recall.length,205);
      assert.equal(mark,r.stored);
      assert.equal(mark-missed,r.found-r.afterDeadline);
      if(traced)assert.equal(Object.values(reasons).reduce((a,b)=>a+b,0),missed);
      rows[arm]={marked:mark,missed,reasons:traced?reasons:null,earlyReturnsNotVisible,
        bracketP95MS:q(widths,.95),bracketMaxMS:q(widths,1),lookupMissSlack,checks:r.checks,audits:r.completed,
        publicationP95MS:q(writes,.95),recallP99MS:r.recallP99MS,recallLate:r.recallLate};
    }
    return {block,world,rows};
  })).flat();
}
const ordinary=summarize('ordinary.txt',4),race=summarize('race.txt',1);
console.log(JSON.stringify({ordinary,race},null,2));
