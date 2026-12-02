import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2];
const src=new URL('../goal8-ready-eight-v1/score.mjs',import.meta.url);
let code=readFileSync(src,'utf8');
const relative="new URL('../goal8-required-ragged-v1/score.mjs',import.meta.url)";
assert.equal(code.split(relative).length,2);
code=code.replace(relative,`new URL('../goal8-required-ragged-v1/score.mjs',${JSON.stringify(src.href)})`);
const rows=[],show=console.log;
try{
  console.log=s=>rows.push(JSON.parse(s));
  await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}finally{console.log=show;}

let i=0;
for(const build of ['ordinary','race']){
  const raw=readFileSync(join(dir,build+'.txt'),'utf8');
  assert(raw.includes('--- PASS: TestResearchLiveEightGate'));
  let row, reclaim;
  for(const line of raw.split('\n')){
    const arm=line.match(/^=== RUN\s+TestResearchFullBacklogRestart\/(control|eight)-\d+$/);
    if(arm){
      row=rows[i++];
      assert.equal(row.arm,arm[1]);
      assert.equal(row.build,build);
      row.matchedStartup={reclaims:[],finished:false,armedRevision:null};
      reclaim=[];
    }
    if(!row)continue;
    const w=row.matchedStartup;
    const startup=line.match(/LAB_RESTART_PHASE place-pending (\d+)$/);
    if(startup){
      assert(!w.finished);
      w.finished=true;
      w.childPlacementMs=+startup[1]/1000;
    }
    const armed=line.match(/LAB_READY_EIGHT_ARMED (\d+)$/);
    if(armed){
      assert(w.finished&&w.armedRevision===null);
      w.armedRevision=+armed[1];
      assert(w.armedRevision>=9);
    }
    const phase=line.match(/LAB_RESUMED_RECLAIM (\d+) (\d+) (\d+) \d+ \d+ \d+ \d+ (\d+)$/);
    if(phase){
      const at=BigInt(phase[1]),rev=+phase[2], width=+phase[3];
      reclaim.push({at,end:at+BigInt(phase[4]),width});
      if(!w.finished)w.reclaims.push({rev,width});
      if(width===8)assert(w.armedRevision!==null&&row.arm==='eight');
    }
    const report=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(report){
      const {Resumed:r}=JSON.parse(report[1]);
      const at=/^(.*?)(?:\.(\d+))?Z$/.exec(r.ReadyWall);
      const base=BigInt(Date.parse(at[1]+'Z'))*1000000n+BigInt((at[2]??'').padEnd(9,'0').slice(0,9));
      row.recallMisses=r.Recall.filter(x=>!x.Valid||x.ElapsedUS>=100000).map(x=>{
        const send=base+BigInt(x.OfferUS)*1000n;
        const end=base+BigInt(x.Index)*10000000n+BigInt(x.ElapsedUS)*1000n;
        return {index:x.Index,live:x.Live,status:x.Status,valid:x.Valid,ms:x.ElapsedUS/1000,
          overlappingSampledReclaimWidths:reclaim.filter(p=>p.at<end&&p.end>send).map(p=>p.width)};
      });
      assert.equal(400-row.wave.recallTimely,row.recallMisses.length);
    }
    if(/^=== RUN/.test(line)&&!line.includes('TestResearchFullBacklogRestart/'))row=undefined;
  }
}
assert.equal(i,rows.length);
for(const r of rows){
  assert(r.matchedStartup.finished);
  assert.deepEqual(r.matchedStartup.reclaims,[{rev:1,width:4}]);
  assert(r.matchedStartup.armedRevision!==null);
  console.log(JSON.stringify(r));
}
