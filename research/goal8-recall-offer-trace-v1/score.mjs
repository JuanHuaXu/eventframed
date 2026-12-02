import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2];
const previous=new URL('../goal8-live-eight-v1/score.mjs',import.meta.url);
let code=readFileSync(previous,'utf8');
const relative="new URL('../goal8-ready-eight-v1/score.mjs',import.meta.url)";
assert.equal(code.split(relative).length,2);
code=code.replace(relative,`new URL('../goal8-ready-eight-v1/score.mjs',${JSON.stringify(previous.href)})`);
const serving=[],log=console.log;
try{
  console.log=s=>serving.push(JSON.parse(s));
  await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}finally{console.log=log;}

const sum=xs=>xs.reduce((a,b)=>a+b,0);
function remaining(key,total,parts){
  const v=total-sum(parts);
  assert(v>=-50,key+': negative remainder '+v);
  return Math.max(0,v);
}
function quantile(xs,q){
  return xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(q*xs.length)-1]/1000:null;
}
function summarize(rows){
  const t=rows.filter(x=>x.us>=80000);
  const count=k=>Object.fromEntries(Object.entries(Object.groupBy(t,k)).map(([x,a])=>[x,a.length]));
  return {
    n:rows.length,
    p50Ms:quantile(rows.map(x=>x.us),.5),p95Ms:quantile(rows.map(x=>x.us),.95),
    p99Ms:quantile(rows.map(x=>x.us),.99),maxMs:quantile(rows.map(x=>x.us),1),
    late:rows.filter(x=>x.us>=1e5).length,failed:rows.filter(x=>x.status!==200).length,
    tail80:t.length,tailDominant:count(x=>x.dominant),tailSqlDominant:count(x=>x.sqlDominant),
  };
}
function wave(w,label,joined){
  const rows=w.Recall.map(q=>{
    const id=label+'-'+String(q.Index).padStart(3,'0'),s=joined.get(id);
    assert(joined.delete(id),'missing offer '+id);
    if(q.Status===200)assert(q.Valid&&s.Phases.attempts>=1,id);
    const p=k=>s.Phases[k]??0;
    assert(Object.values(s.Phases).every(x=>Number.isFinite(x)&&x>=0),id);
    const offer=q.OfferUS-q.Index*10000;
    assert(offer>=0,id);
    const keys=['archive_gate','learning_gate','route_enter_wait','route_enter_hold','route_exit_wait','route_exit_hold','route_diag'];
    const handlerPhases=Object.fromEntries(keys.map(k=>[k,p(k)]));
    const phase={offer,
      clientWire:remaining(id+':wire',q.ElapsedUS,[offer,s.HandlerUS]),...handlerPhases,
      handlerOther:remaining(id+':handler',s.HandlerUS,[...Object.values(handlerPhases),p('service')]),
      nomination:p('nomination'),journal:p('journal'),retryBackoff:p('backoff'),auditAdmission:p('audit_admission'),
      serviceOther:remaining(id+':service',p('service'),[p('nomination'),p('journal'),p('backoff'),p('audit_admission')]),
    };
    const sqlite={begin:p('sqlite_begin'),insert:p('sqlite_insert'),commit:p('sqlite_commit')};
    sqlite.other=remaining(id+':sqlite',p('sqlite_binding'),Object.values(sqlite));
    const search={append:p('append_search'),frozen:p('frozen_search')};
    search.other=remaining(id+':search',p('nomination'),Object.values(search));
    const nativeSearch=Object.fromEntries(['search_event_wait','search_collection','search_stats','search_backend','search_decode'].map(k=>[k,p(k)]));
    const largest=o=>Object.keys(o).reduce((a,b)=>o[a]>=o[b]?a:b);
    return {index:q.Index,live:q.Live,status:q.Status,us:q.ElapsedUS,attempts:p('attempts'),
      dominant:largest(phase),sqlDominant:largest(sqlite),phase,sqlite,search,nativeSearch};
  });
  return {
    all:summarize(rows),historical:summarize(rows.filter(x=>!x.live)),
    live:summarize(rows.filter(x=>x.live)),
    tail:rows.filter(x=>x.us>=80000||x.status!==200),
  };
}
let i=0;
for(const build of ['ordinary','race']){
  const joined=new Map();
  for(const line of readFileSync(join(dir,build+'.txt'),'utf8').split('\n')){
    const s=line.match(/LAB_RECALL_OFFER_PHASE (.+)$/);
    if(s){
      const r=JSON.parse(s[1]);
      assert(!joined.has(r.ID),'duplicate offer '+r.ID);
      joined.set(r.ID,r);
    }
    const m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const {First,Resumed}=JSON.parse(m[1]),r=serving[i++];
    assert.equal(r.build,build);
    assert.equal(r.arm,First.Arm);
    assert.equal(joined.size,800);
    const first=wave(First,'first',joined),resumed=wave(Resumed,'resumed',joined);
    assert.equal(joined.size,0);
    console.log(JSON.stringify({...r,recallTrace:{first,resumed}}));
  }
  assert.equal(joined.size,0);
}
assert.equal(i,serving.length);
assert.equal(i,8);
