import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sha} from './priority.mjs';
const [out,w]=process.argv.slice(2);
const read=name=>readFileSync(join(out,name),'utf8');
const plan=read('plan.json');
const promptHashes=JSON.parse(read('prompt-hashes.json')),prompts=JSON.parse(read('prompts.json'));
for(const [a,s] of Object.entries(prompts))assert.equal(sha(s),promptHashes[a]);
const p=JSON.parse(plan);
function execute(tasks){
  const t=process.hrtime.bigint();
  const raw=execFileSync(join(w,'target'),[],{input:JSON.stringify(tasks),encoding:'utf8',stdio:['pipe','pipe','pipe'],
    env:{HOME:join(w,'home'),PATH:'/usr/bin:/bin',LC_ALL:'C'},timeout:5000});
  return {...JSON.parse(raw),WallNS:Number(process.hrtime.bigint()-t)};
}
const full=execute(p.tasks);
writeFileSync(join(out,'labels.json'),JSON.stringify({PlanSHA:sha(plan),...full},null,2)+'\n',{flag:'wx'});
const arms=Object.keys(p.allocations);
const rounds=[];
for(let i=0;i<12;i++){
  const row={};
  for(let j=0;j<arms.length;j++){
    const arm=arms[(i+j)%arms.length],tasks=p.allocations[arm].map(id=>p.tasks.find(t=>t.ID===id));
    const {Decisions,ParseNS,WallNS}=execute(tasks);
    assert.deepEqual(Decisions.map(x=>x.ID),p.allocations[arm]);
    row[arm]={ParseNS,WallNS};
  }
  rounds.push(row);
}
writeFileSync(join(out,'cost-repeat.json'),JSON.stringify(rounds,null,2)+'\n',{flag:'wx'});
