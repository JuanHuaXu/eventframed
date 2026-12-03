import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const d=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const pct=(a,p)=>a.length?a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
const sum=a=>a.reduce((x,y)=>x+y,0);
function parse(folder,file,waves,repeat){
  const text=readFileSync(join(d,folder,file),'utf8');
  for(const tag of ['TestPhaseIsolation','TestReadyFIFO','TestReadyDoesNotWait','TestHandlerAuditTrace'])assert.ok(text.includes('--- PASS: '+tag));
  if(repeat)assert.ok(text.includes('--- PASS: TestReadyRetainsActualView'));
  const rows=text.split('\n').filter(l=>l.startsWith('READY_PINS ')).map(l=>JSON.parse(l.slice(11)));
  assert.equal(rows.length,waves);
  const by={};
  for(const r of rows){
    assert.ok(['steady','burst'].includes(r.arrival)&&['spread','cluster'].includes(r.jobs)
      &&[52813,78233].includes(r.seed)&&['separate','ready'].includes(r.mode));
    const k=[r.arrival,r.jobs,r.seed].join('/'),g=by[k]??={};
    assert.ok(!(r.mode in g));
    const capOK=r.capture.filter(c=>c.status===200);
    let lsn=r.start_lsn,stamp=0;
    for(const c of capOK){assert.ok(c.published>stamp&&c.lsn>lsn&&c.done<=c.published);stamp=c.published;lsn=c.lsn;}
    const measurements={};
    for(const [name,length,deadline] of [['capture',40,1e8],['recall',100,1e8],['audit',12,2e7]]){
      const list=r[name];
      assert.equal(list.length,length);
      for(const x of list){
        assert.ok(x.enqueue>=x.offer&&x.done>=x.enqueue);
        if(x.start===0)assert.equal(x.status,429);
        else assert.ok(x.start>=x.enqueue&&x.done>=x.start);
      }
      measurements[name]={offered:length,failed:list.filter(x=>x.status!==200).length,
        missed:list.filter(x=>x.status!==200||x.done-x.offer>deadline).length,
        p99:pct(list.map(x=>x.done-x.offer),.99),
        p95:pct(list.map(x=>x.done-x.offer),.95)};
    }
    const groups=new Map();
    for(const [i,x] of r.audit.entries()){
      assert.equal(x.lsn,capOK.filter(c=>c.published<=x.enqueue).at(-1)?.lsn??r.start_lsn);
      if(x.status!==200)continue;
      assert.ok(x.group>0&&x.group<=i+1&&x.size>=1&&x.size<=(r.mode==='ready'?4:1));
      assert.ok(x.released===x.done&&x.pinned<=x.released);
      assert.equal(x.spans.length,2);
      let previous=Math.max(x.start,x.pinned);
      for(const t of x.spans){
        assert.ok(t.intent>=previous&&t.acquired>=t.intent&&t.finished>=t.acquired&&t.finished<=x.released);
        previous=t.finished;
      }
      const v=groups.get(x.group)??[];v.push({i,x});groups.set(x.group,v);
    }
    const lock=[],holds=[],size=[],computed=[],followers=[];
    for(const [id,g] of groups){
      const {i,x}=g[0];
      assert.equal(i+1,id);assert.equal(g.length,x.size);
      assert.ok(x.pin_lock.intent>=x.start&&x.pin_lock.acquired>=x.pin_lock.intent&&x.pin_lock.finished>=x.pin_lock.acquired&&x.pinned>=x.pin_lock.finished);
      lock.push(x.pin_lock.acquired-x.pin_lock.intent);holds.push(x.released-x.pinned);size.push(x.size);
      for(const [j,v] of g.entries()){
        assert.equal(v.x.lsn,x.lsn);assert.equal(v.x.size,g.length);
        assert.equal(v.x.pinned,x.pinned);assert.equal(v.x.released,x.released);
        assert.ok(r.audit.slice(i,v.i).every(a=>a.start===0||a.group===id));
        if(j>0){
          assert.equal(v.x.pin_lock.intent,0);
          followers.push(v.x.start-v.x.enqueue);
        }
        computed.push(...v.x.spans);
      }
    }
    g[r.mode]={...measurements,pins:groups.size,groupSizes:size,scanCount:computed.length,
      pinWaitTotal:sum(lock),pinHoldTotal:sum(holds),pinHoldP95:pct(holds,.95),followerQueueP95:pct(followers,.95)};
  }
  for(const x of Object.values(by))assert.equal(Object.keys(x).length,2);
  return by;
}
function summary(folder,repeat){
  const ordinary=parse(folder,'ordinary.txt',16,repeat),race=parse(folder,'race.txt',2,repeat);
  assert.equal(Object.keys(ordinary).length,8);
  assert.deepEqual(Object.keys(race),['burst/cluster/52813']);
  const joint=Object.values(ordinary).filter(({separate,ready})=>ready.capture.missed+ready.recall.missed+ready.audit.missed===0
    &&ready.capture.p99<=1.05*separate.capture.p99&&ready.recall.p99<=1.05*separate.recall.p99).length;
  return {ordinary,race,joint};
}
console.log(JSON.stringify({screen:summary('screen',false),repeat:summary('repeat',true)},null,2));
