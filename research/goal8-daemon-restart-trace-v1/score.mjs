import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const graph=readFileSync(join(dir,'graph-controls.txt'),'utf8');
const work=readFileSync(join(dir,'controls.txt'),'utf8');
assert.equal((graph.match(/^    --- PASS: TestResearchDaemonGraphPair\//gm)??[]).length,5);
assert.match(work,/^--- PASS: TestResearchAuditWakeBudget \(/m);
assert.equal((work.match(/^        --- PASS: TestResearchAuditCutoff\//gm)??[]).length,24);
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
const tag='DAEMON_WAVE ',rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
assert.equal(rows.length,8);
const modes=['fast-wake-light-pair','fast-wake-light-pair-boot','fast-wake-loaded-pair','fast-wake-loaded-pair-boot'];
const names=['main','store_begin','native_begin','native_end','generation_begin','generation_end','store_end',
  'rank_begin','rank_end','service_begin','service_end','prime_begin','listen_begin','listen_end','capture_enter','capture_durable'];
const tiers={capture:240,recall:600,audit:72,rotate:10};
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const waves={};
for(const [i,r] of rows.entries()){
  const seed=i<4?208593690:1469792172, mode=modes[i<4?i:7-i];
  const loaded=mode.includes('loaded'),traced=mode.endsWith('boot');
  assert.equal(r.Seed,seed);assert.equal(r.Policy,mode);assert.equal(r.Profile,false);
  assert.equal(r.CadenceMS,50);assert.equal(r.Archives,0);assert.equal(r.AfterIdle.enabled,false);
  assert.equal(r.Replayed,loaded?960:0);
  assert.ok([r.SpawnNS,r.ReadyNS,r.FreshNS].every(nn)&&r.SpawnNS<=r.ReadyNS&&r.ReadyNS<=r.FreshNS);
  assert.equal(r.Offers?.length??0,loaded?3688:0);
  if(loaded){
    for(const [op,count] of Object.entries(tiers)){
      const xs=r.Offers.filter(o=>o.Op===op);assert.equal(xs.length,count*4);
      for(const [idx,o] of xs.entries()){
        const b=Math.floor(idx/count),j=idx%count,burst=b%2===1;
        const ms=op==='capture'?(burst?Math.floor(j/4)*100+j%4*2:j*25)
          :op==='recall'?(burst?Math.floor(j/10)*100+j%10*2:j*10)+1
          :op==='audit'?Math.floor(j/3)*250+3:j*500+495;
        assert.equal(o.Offer,(b*6000+ms)*1e6,'retimed preparation');
        assert.ok(o.Error===''&&nn(o.Start-o.Offer)&&nn(o.Done-o.Start));
        if(op==='capture')assert.equal(o.Code,200);
        if((op==='recall'||op==='audit')&&o.Code===200)assert.ok(o.Journal);
      }
    }
  }
  const journals=loaded?r.Offers.filter(o=>(o.Op==='recall'||o.Op==='audit')&&o.Code===200).length+2:2;
  assert.equal(r.LiveJournals,journals);
  assert.ok(r.Background.LabGraphHits>=journals-1);
  assert.equal(traced,r.BootStages!==null);
  let child=null;
  if(traced){
    const m=r.BootStages;
    assert.deepEqual(Object.keys(m).sort(),names.slice().sort(),'missing or unexpected startup markers');
    assert.ok(names.every((name,j)=>nn(m[name])&&(j===0||m[name]>=m[names[j-1]])),'non-monotone startup chronology');
    assert.ok(m.listen_end<=r.ReadyNS&&m.capture_durable<=r.FreshNS,'child clock outside parent observation');
    const capture=m.capture_durable-m.capture_enter;
    assert.ok(capture<=r.FreshNS-r.ReadyNS,'capture longer than the parent ready-to-ack interval');
    child={processToListenNS:m.listen_end-m.main,nativeOpenNS:m.native_end-m.native_begin,
      generationOpenNS:m.generation_end-m.generation_begin,wholeStoreNS:m.store_end-m.store_begin,
      storeOtherNS:m.store_end-m.store_begin-(m.native_end-m.native_begin)-(m.generation_end-m.generation_begin),
      rankOpenNS:m.rank_end-m.rank_begin,serviceNS:m.service_end-m.service_begin,
      primeNS:m.listen_begin-m.prime_begin,bindNS:m.listen_end-m.listen_begin,firstCaptureNS:capture};
    assert.ok(Object.values(child).every(nn));
  }
  (waves[seed]??={})[mode]={spawnNS:r.SpawnNS,readyNS:r.ReadyNS,firstFreshNS:r.FreshNS,
    captureAfterReadyNS:r.FreshNS-r.ReadyNS,replayed:r.Replayed,journals:r.LiveJournals,absolute:r.FreshNS<=1e8,child};
}
const perturbation=Object.fromEntries(Object.entries(waves).map(([seed,z])=>[seed,{
  light:z[modes[1]].firstFreshNS<=1.05*z[modes[0]].firstFreshNS,
  loaded:z[modes[3]].firstFreshNS<=1.05*z[modes[2]].firstFreshNS
}]));
console.log(JSON.stringify({waves,perturbation},null,2));
