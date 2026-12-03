import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const d=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const percentile=(a,p)=>a.length?a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
const med=a=>percentile(a,.5);
const sum=a=>a.reduce((x,y)=>x+y,0);
function read(dir,name,count,refined){
  const raw=readFileSync(join(d,dir,name),'utf8');
  for(const x of ['TestPhaseIsolation','TestHandlerAuditTrace'])assert.ok(raw.includes('--- PASS: '+x));
  const control=raw.match(/^PHASE_CONTROL (\d+) (\d+) (\d+)$/m)?.slice(1).map(Number);
  assert.ok(control&&control[0]>=5e6&&control[1]>=5e6&&control[1]>control[2]);
  const pinControl=Number(raw.match(/^PIN_CONTROL (\d+)$/m)?.[1]??0);
  if(refined)assert.ok(pinControl>=5e6);
  const rows=raw.split('\n').filter(l=>l.startsWith('HANDLER_AUDIT ')).map(l=>JSON.parse(l.slice(14)));
  assert.equal(rows.length,count);
  const groups={};
  for(const r of rows){
    assert.ok(['steady','burst'].includes(r.arrival)&&[17539,61283].includes(r.seed)&&['sham','history'].includes(r.mode));
    const group=groups[r.arrival+'/'+r.seed]??={};assert.ok(!(r.mode in group));
    const wave={};
    for(const [name,n,deadline] of [['capture',40,1e8],['recall',100,1e8],['audit',12,2e7]]){
      assert.equal(r[name].length,n);
      const a=r[name],p=a.filter(x=>x.start>0);
      for(const x of a){
        assert.ok(Number.isInteger(x.offer)&&x.offer>=0&&x.enqueue>=x.offer&&x.done>=x.enqueue);
        if(x.start===0)assert.equal(x.status,429);
        else assert.ok(x.start>=x.enqueue&&x.done>=x.start);
      }
      wave[name]={
        offered:n, success:a.filter(x=>x.status===200).length,
        refused:a.filter(x=>x.start===0).length,
        statusCounts:Object.fromEntries([...new Set(a.map(x=>x.status))].map(k=>[k,a.filter(x=>x.status===k).length])),
        missed:a.filter(x=>x.status!==200||x.done-x.offer>deadline).length,
        p99:percentile(a.map(x=>x.done-x.offer),.99),
        dispatchP95:percentile(a.map(x=>x.enqueue-x.offer),.95),
        queueP95:percentile(p.map(x=>x.start-x.enqueue),.95),
        serviceP95:percentile(p.map(x=>x.done-x.start),.95),
      };
    }
    const ok=r.capture.filter(c=>c.status===200);
    let lsn=r.start_lsn, prior=0;
    for(const c of ok){assert.ok(c.published>=c.done&&c.published>prior&&c.lsn>lsn);lsn=c.lsn;prior=c.published;}
    const phases=[];
    for(const x of r.audit){
      const offerLSN=ok.filter(c=>c.published<=x.enqueue).at(-1)?.lsn??r.start_lsn;
      assert.equal(x.lsn,offerLSN);
      if(r.mode==='sham'||x.status!==200)continue;
      assert.equal(x.spans.length,2);
      let floor=x.pinned;
      assert.ok(floor>=x.start);
      for(const t of x.spans){assert.ok(t.intent>=floor&&t.acquired>=t.intent&&t.finished>=t.acquired&&t.finished<=x.done);floor=t.finished;}
      const lock=sum(x.spans.map(t=>t.acquired-t.intent));
      const scan=sum(x.spans.map(t=>t.finished-t.acquired));
      const setup=x.pinned-x.start, queue=x.start-x.enqueue, dispatch=x.enqueue-x.offer;
      let pinLock=0;
      if(refined){
        const p=x.pin_lock;
        assert.ok(p.intent>=x.start&&p.acquired>=p.intent&&p.finished>=p.acquired&&p.finished<=x.pinned);
        pinLock=p.acquired-p.intent;
      }
      const other=x.done-x.offer-dispatch-queue-setup-lock-scan;
      assert.ok(other>=0);
      phases.push({dispatch,queue,setup,pinLock,setupOther:setup-pinLock,lock,scan,other,total:x.done-x.offer});
    }
    wave.auditPhase=Object.fromEntries(['dispatch','queue','setup','pinLock','setupOther','lock','scan','other','total'].map(k=>[
      k,{median:med(phases.map(x=>x[k])),p95:percentile(phases.map(x=>x[k]),.95),sum:sum(phases.map(x=>x[k]))},
    ]));
    wave.witnesses=phases.length;
    group[r.mode]=wave;
  }
  for(const g of Object.values(groups))assert.equal(Object.keys(g).length,2);
  return {groups,control,pinControl:refined?pinControl:null};
}
const both=(dir,refined)=>({ordinary:read(dir,'ordinary.txt',8,refined),race:read(dir,'race.txt',2,refined)});
console.log(JSON.stringify({screen:both('screen',false),refined:both('refined',true)},null,2));
