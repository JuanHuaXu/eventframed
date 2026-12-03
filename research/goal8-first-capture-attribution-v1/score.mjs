import assert from 'node:assert/strict';
import {readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {blocks} from './plan.mjs';

const tag='SERIAL_TIMED_RESTART ';
const names=['open','queueConfig','beforePut','putToEnqueue','enqueueToPickup','pickupToLock',
  'lockWait','beforeNative','nativeTxn','txnToReply','replyToACK'];
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const median=xs=>{const a=xs.slice().sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
const sum=xs=>xs.reduce((a,b)=>a+b,0);

function phases(r){
  if(!Object.hasOwn(r,'marks_ns'))return null;
  assert.ok(r.marks_ns.length===9,'wrong number of phase boundaries');
  assert.ok(r.marks_ns.every(valid),'invalid phase clock');
  const endpoints=[0,r.open_ns,...r.marks_ns,r.ack_ns];
  const ds=names.map((_,i)=>endpoints[i+1]-endpoints[i]);
  assert.ok(ds.every(valid),'unordered phase clocks');
  assert.ok(ds[names.indexOf('nativeTxn')]>0,'missing native transaction');
  assert.equal(sum(ds),r.ack_ns,'phase sum mismatch');
  return Object.fromEntries(names.map((name,i)=>[name,ds[i]]));
}

export function readPairs(text,race){
  assert.ok(text.includes('--- PASS: TestResearchSerialTimedRestart ('));
  assert.doesNotMatch(text,/DATA RACE/);
  const plan=race?blocks.slice(0,1):blocks;
  const rows=text.split('\n').filter(line=>line.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
  assert.equal(rows.length,plan.length*6,'missing fixed launch count');
  let at=0;
  return plan.map(b=>{
    const pairs={};
    for(const want of b.pairs){
      const got=rows.slice(at,at+2);
      at+=2;
      for(const [i,r] of got.entries()){
        const {seed,cut,width,kind,role}=r;
        const traced=Object.hasOwn(r,'marks_ns');
        assert.deepEqual({seed,cut,width,kind,role,traced},want[i],'seed/cut/trace/role schedule mismatch');
        assert.ok(r.captures===257&&r.journals===16,'incorrect recovery counts');
        assert.equal(r.archive_restored,cut==='archive-sealed','incorrect recovered archive state');
        assert.ok(valid(r.ack_ns)&&valid(r.open_ns)&&r.ack_ns>=r.open_ns&&r.open_ns>0);
      }
      const [a,c]=got.slice().sort((a,b)=>a.role-b.role);
      const ap=phases(a),cp=phases(c);
      const byPhase=ap?Object.fromEntries(names.map(k=>[k,cp[k]-ap[k]])):null;
      const deltaNS=c.ack_ns-a.ack_ns;
      if(byPhase)assert.equal(sum(Object.values(byPhase)),deltaNS);
      const ratio=c.ack_ns/a.ack_ns;
      pairs[a.kind]={
        firstRole:got[0].role,
        role0:{width:a.width,openNS:a.open_ns,ackNS:a.ack_ns,phases:ap},
        role1:{width:c.width,openNS:c.open_ns,ackNS:c.ack_ns,phases:cp},
        deltaNS,ratio,phaseDelta:byPhase,absolute:c.ack_ns<=1e8,relative:ratio<=1.05,
      };
    }
    const a=pairs['cross-off'],t=pairs['cross-on'];
    return {block:b.i,seed:b.seed,cut:b.cut,pairs,
      traceWithin:a.role0.ackNS*1.05>=t.role0.ackNS&&a.role1.ackNS*1.05>=t.role1.ackNS};
  });
}
function summarize(ordinary,race){
  const byKind=Object.fromEntries(['same-off','cross-off','cross-on'].map(k=>{
    const pairs=ordinary.map(b=>b.pairs[k]);
    return [k,{n:pairs.length,absolutePass:pairs.filter(p=>p.absolute).length,
      relativePass:pairs.filter(p=>p.relative).length,medianRatio:median(pairs.map(p=>p.ratio)),
      rangeRatio:[Math.min(...pairs.map(p=>p.ratio)),Math.max(...pairs.map(p=>p.ratio))]}];
  }));
  const phaseMedians=Object.fromEntries(names.map(k=>[k,median(ordinary.flatMap(b=>{
    const t=b.pairs['cross-on'];
    return [t.role0.phases[k],t.role1.phases[k]];
  }))]));
  const traceWithin=ordinary.filter(b=>b.traceWithin).map(b=>b.block);
  return {ordinary,race,byKind,traceWithin,phaseMedians};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
  const read=k=>readFileSync(join(dir,k+'.txt'),'utf8');
  console.log(JSON.stringify(summarize(readPairs(read('ordinary'),false),readPairs(read('race'),true)),null,2));
}
