import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const args=process.argv[2];
const source=new URL('../goal8-required-ragged-v1/score.mjs',import.meta.url);
let code=readFileSync(source,'utf8');
for(const [a,b] of [
  ['import.meta.url',JSON.stringify(source.href)],
  ['(control|required)-','(control|retire)-'],
  ["['control','required','required','control']","['control','retire','retire','control']"],
  ["assert.equal(row.arm==='required',layout[4]==='true');","assert.equal(layout[4],'true');"],
  ["      assert.equal(row.arm,'required');","      assert(['control','retire'].includes(row.arm));"],
]){
  assert.equal(code.split(a).length,2,a);
  code=code.replace(a,b);
}
const rows=[],log=console.log;
try{
  console.log=s=>rows.push(JSON.parse(s));
  await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}finally{console.log=log;}

let index=0;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
for(const build of ['ordinary','race']){
  const raw=readFileSync(join(args,build+'.txt'),'utf8');
  assert(raw.includes('--- PASS: TestResearchRetireFirstPrefetch'));
  const seen=[];
  let skipped=[], reclaim=[],prep=0,adopt=0, row;
  for(const line of raw.split('\n')){
    const arm=line.match(/^=== RUN\s+TestResearchFullBacklogRestart\/(control|retire)-\d+$/);
    if(arm){
      row=rows[index++];
      assert.equal(row.build,build);
      assert.equal(row.arm,arm[1]);
      seen.push(row);
      skipped=[];reclaim=[];prep=adopt=0;
    }
    if(!row)continue;
    const d=line.match(/LAB_SEAL_PRESSURE (\d+) \d+ (\d+)$/);
    if(d){
      assert.equal(row.arm,'retire');
      assert(+d[2]>=1&&+d[2]<=4);
      skipped.push(BigInt(d[1]));
    }
    const r=line.match(/LAB_RESUMED_RECLAIM (\d+) \d+ (\d+) \d+ \d+ \d+ (\d+) (\d+)$/);
    if(r)reclaim.push({at:BigInt(r[1]),n:+r[2],backoff:+r[3],total:+r[4]});
    if(/LAB_SEAL_PREP start \d+ \d+$/.test(line))prep++;
    if(/LAB_SEAL_PREP adopt \d+ \d+$/.test(line))adopt++;
    const m=line.match(/RESUMED_MIXED_LOAD (.+)$/);
    if(m){
      const {Resumed}=JSON.parse(m[1]);
      const begin=BigInt(Date.parse(Resumed.ReadyWall))*1000000n, end=begin+4000000000n;
      const inWindow=t=>t>=begin&&t<end;
      const matched=reclaim.filter(r=>inWindow(r.at));
      row.pipeline={skipped:skipped.length,started:prep,adopted:adopt,resumedSkipped:skipped.filter(inWindow).length,
        resumedReclaimedRows:sum(matched.map(x=>x.n)),resumedBackoffMs:sum(matched.map(x=>x.backoff))/1e6,
        resumedReclaimMs:sum(matched.map(x=>x.total))/1e6};
      assert(row.pipeline.adopted<=row.pipeline.started);
      assert(row.pipeline.resumedReclaimedRows>0);
    }
    if(/^=== RUN/.test(line)&&!line.includes('TestResearchFullBacklogRestart/'))row=undefined;
  }
  assert.deepEqual(seen.map(r=>r.arm),['control','retire','retire','control']);
  for(const r of seen)console.log(JSON.stringify(r));
}
assert.equal(index,rows.length);
