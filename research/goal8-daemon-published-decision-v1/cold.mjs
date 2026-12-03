import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const root=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const clocks=['aligned','shifted'];
const triplet=new Set(['audit-000','audit-001','audit-002']);
const p99=xs=>xs.slice().sort((a,b)=>a-b)[Math.ceil(.99*xs.length)-1];
const age=o=>o.Done-o.Offer;
const late=o=>o.Code!==200||age(o)>20e6;
const result={};
for(const clock of clocks){
  const dir=join(root,clock);
  let raw;
  try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
  assert.match(raw,/^--- PASS: TestResearchDaemonContract \(/m);
  const xs=raw.split('\n').filter(l=>l.startsWith('DAEMON_WAVE ')).map(l=>JSON.parse(l.slice(12)));
  assert.equal(xs.length,8);
  result[clock]=xs.map(r=>{
    const offers=r.Offers.filter(o=>o.Op==='audit');
    assert.equal(offers.length,288);
    const cold=offers.filter(o=>triplet.has(o.ID)),remaining=offers.filter(o=>!triplet.has(o.ID));
    assert.equal(cold.length,3);
    const slowest=offers.slice().sort((a,b)=>age(b)-age(a)).slice(0,3);
    const arm=r.Policy.split('-reserve-fixed')[1].replace(/-boot$/,'')||'stock';
    return {seed:r.Seed,arm,coldBuildNS:r.NativeBefore.FixedRead.BuildNS,
      firstTripletInSlowestThree:slowest.filter(o=>triplet.has(o.ID)).length,
      fullP99NS:p99(offers.map(age)),remainingP99NS:p99(remaining.map(age)),
      fullMisses:offers.filter(late).length,remainingMisses:remaining.filter(late).length};
  });
}
console.log(JSON.stringify(result,null,2));
