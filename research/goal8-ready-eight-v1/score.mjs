import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const directory=process.argv[2];
const source=new URL('../goal8-required-ragged-v1/score.mjs',import.meta.url);
let code=readFileSync(source,'utf8');
for(const [a,b] of [
  ['import.meta.url',JSON.stringify(source.href)],
  ['(control|required)-','(control|eight)-'],
  ["['control','required','required','control']","['control','eight','eight','control']"],
  ["assert.equal(row.arm==='required',layout[4]==='true');","assert.equal(layout[4],'true');"],
  ["      assert.equal(row.arm,'required');","      assert(['control','eight'].includes(row.arm));"],
]){
  assert.equal(code.split(a).length,2,a);
  code=code.replace(a,b);
}
const rows=[],log=console.log;
try{
  console.log=s=>rows.push(JSON.parse(s));
  await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}finally{console.log=log;}
let i=0;
for(const build of ['ordinary','race']){
  const raw=readFileSync(join(directory,build+'.txt'),'utf8');
  assert(raw.includes('--- PASS: TestResearchEightReclaimCrash'));
  for(const cut of ['seal:before','seal:during','seal:after','reclaim:after-native','retire:during','retire:after']){
    assert(raw.includes('EIGHT_RECLAIM_CUT '+cut+' SIGKILL'));
  }
  assert.equal([...raw.matchAll(/EIGHT_RECLAIM_EXACT manifest=8 native=0 replay=8 view=8/g)].length,6);
  let row, events, seen;
  const arms=[];
  for(const line of raw.split('\n')){
    const arm=line.match(/^=== RUN\s+TestResearchFullBacklogRestart\/(control|eight)-\d+$/);
    if(arm){
      row=rows[i++];
      assert.equal(row.arm,arm[1]);
      assert.equal(row.build,build);
      arms.push(row);
      events=[];
      seen=new Set();
    }
    if(!row)continue;
    const reclaimed=line.match(/LAB_READY_EIGHT_RETIRED (\d+)$/);
    if(reclaimed){
      assert.equal(row.arm,'eight');
      assert(!seen.has(+reclaimed[1]));
      seen.add(+reclaimed[1]);
    }
    const r=line.match(/LAB_RESUMED_RECLAIM (\d+) (\d+) (\d+) \d+ \d+ \d+ \d+ (\d+)$/);
    if(r)events.push({at:BigInt(r[1]),rev:+r[2],width:+r[3],ns:+r[4]});
    const report=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(report){
      const {Resumed}=JSON.parse(report[1]);
      const start=BigInt(Date.parse(Resumed.ReadyWall))*1000000n;
      assert(events.filter(e=>e.width===8).every(e=>seen.has(e.rev)));
      assert.equal(events.filter(e=>e.width===8).length,seen.size);
      const sample=events.filter(e=>e.at>=start&&e.at<start+4000000000n);
      const widths=Object.fromEntries([1,2,4,8].map(w=>[w,sample.filter(e=>e.width===w).length]));
      assert.equal(Object.values(widths).reduce((a,b)=>a+b,0),sample.length);
      row.eight={total:seen.size,resumed:widths[8],widths,
        sampledRows:sample.reduce((n,e)=>n+e.width,0),sampledReclaimMs:sample.reduce((n,e)=>n+e.ns,0)/1e6};
    }
    if(/^=== RUN/.test(line)&&!line.includes('TestResearchFullBacklogRestart/'))row=undefined;
  }
  assert.deepEqual(arms.map(r=>r.arm),['control','eight','eight','control']);
  for(const row of arms)console.log(JSON.stringify(row));
}
assert.equal(i,rows.length);
