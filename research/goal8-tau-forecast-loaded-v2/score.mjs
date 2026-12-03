import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {fit,lag} from './design.mjs';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
function read(name){
  try{return readFileSync(join(dir,name),'utf8');}
  catch(e){
    if(e.code!=='ENOENT')throw e;
    return gunzipSync(readFileSync(join(dir,name+'.gz'))).toString();
  }
}
const calibration=JSON.parse(read('calibration.json'));
assert.deepEqual(calibration,fit());
assert.match(read('design.txt'),/pass 3/);
const p=(xs,q)=>xs.length?xs.sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1]:null;
const arms=['fixed','timer','forecast'];
const seed=block=>(0xcfa0b34d+Math.imul(block,0x9e3779b9))>>>0;
function summarize(filename,blocks){
  const raw=read(filename);
  assert.match(raw,/^PASS$/m);
  const items=tag=>[...raw.matchAll(new RegExp(tag+' (\\{[^\\n]+\\})','g'))].map(m=>JSON.parse(m[1]));
  const reports=items('RESULT'),details=items('DETAIL');
  assert.equal(reports.length,blocks*6);
  assert.equal(details.length,reports.length);
  const expected=Array.from({length:blocks},(_,block)=>['stable','delayed'].flatMap(world=>
    arms.map((_,i)=>[block,world,arms[(i+block)%3]]))).flat();
  assert.deepEqual(reports.map(r=>[r.block,r.world,r.arm]),expected);
  return Array.from({length:blocks},(_,block)=>['stable','delayed'].map(world=>{
    const find=(list,arm)=>{
      const z=list.filter(r=>r.block===block&&r.world===world&&r.arm===arm);
      assert.equal(z.length,1);
      return z[0];
    };
    const measured={};
    for(const arm of arms){
      const r=find(reports,arm),d=find(details,arm);
      assert.equal(r.issued,64);
      assert.equal(r.spacingMS,12);
      assert.equal(r.recallOffers,205);
      assert.equal(r.recoveredRecall,205);
      assert.equal(r.recoveredResult,r.stored);
      assert.equal(r.wrong+r.errors+r.queued,0);
      assert.ok(r.accepted>0);
      assert.equal(r.completed,r.accepted);
      assert.equal(r.found,r.acks);
      assert.equal(r.found+r.missed,r.stored);
      let marked=0,timely=0,found=0,confirmedByDeadline=0;
      const lags=[],writes=[];
      assert.equal(d.publication.length,64);
      const maxOffers=Array.from({length:64},(_,i)=>
        arm==='fixed'?5:calibration[i%2][arm].slots.length).reduce((a,b)=>a+b,0);
      assert.ok(r.checks>=64&&r.checks<=maxOffers);
      for(const [i,row] of d.publication.entries()){
        const offerLag=lag(seed(block),i,i%2,world==='delayed'),o=r.observation[i];
        const due=(i*12+offerLag)*1e6,deadline=(i*12+60)*1e6;
        assert.equal(r.paired[i],0);
        if(offerLag===0){
          assert.equal(o+row.end+r.boundaries[i]+r.arrived[i],0);
          continue;
        }
        assert.equal(row.offer,due);
        assert.ok(due<=r.arrived[i]&&r.arrived[i]<=row.start&&row.start<=row.end);
        assert.ok(r.boundaries[i]>0);
        marked++;
        if(row.end<=deadline)confirmedByDeadline++;
        writes.push((row.end-due)/1e6);
        if(o>0){
          assert.ok(o>=due);
          found++;
          if(o<=deadline){timely++;lags.push(Math.max(0,o-row.end)/1e6);}
        }
      }
      assert.equal(r.stored,marked);
      assert.equal(r.found,found);
      assert.equal(r.found-r.afterDeadline,timely);
      assert.equal(r.stored-r.returnsLate,confirmedByDeadline);
      const recall=d.recall.map(x=>(x.end-x.offer)/1e6);
      assert.equal(recall.length,205);
      assert.equal(r.recallP99MS,p(recall,.99));
      assert.equal(r.recallLate,recall.filter(x=>x>=100).length);
      measured[arm]={marked,timely,found,confirmedByDeadline,checks:r.checks,
        lagP95:p(lags,.95),publicationP95:p(writes,.95),recallP99:r.recallP99MS,
        recallTimely:205-r.recallLate,audits:r.completed,
        completeCost:timely===marked?(r.checks+lags.reduce((a,b)=>a+b,0)/12)/64:null};
    }
    const {fixed,timer,forecast}=measured;
    const usable=fixed.completeCost!==null&&timer.completeCost!==null;
    const best=usable?(fixed.completeCost<timer.completeCost?fixed:timer):null;
    const passes=!!best&&forecast.completeCost!==null&&forecast.checks<=best.checks&&
      forecast.completeCost<=.95*best.completeCost&&forecast.recallTimely>=best.recallTimely&&
      forecast.recallP99<=1.05*best.recallP99;
    return {block,world,usable,measured,passes};
  })).flat();
}
const ordinary=summarize('ordinary.txt',4),race=summarize('race.txt',1);
console.log(JSON.stringify({calibration,ordinary,race,promote:ordinary.every(row=>row.passes)},null,2));
