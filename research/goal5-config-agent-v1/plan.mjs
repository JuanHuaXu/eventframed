import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {allocate,sha} from './priority.mjs';
const [out,work]=process.argv.slice(2);
const base=JSON.parse(readFileSync(join(work,'cases.json'),'utf8'));
const tasks=base.map((q,i)=>({...q,ID:'Q'+String(i+1).padStart(2,'0')}));
assert.ok(tasks.length>=16&&tasks.length<=30);
assert.equal(new Set(tasks.map(q=>JSON.stringify(q.Args))).size,tasks.length);
function call(binary,args,input){
  const start=process.hrtime.bigint();
  const raw=execFileSync(join(work,binary),args,{input,encoding:'utf8',stdio:['pipe','pipe','pipe'],
    env:{HOME:join(work,'home'),PATH:'/usr/bin:/bin',LC_ALL:'C'},timeout:5000});
  return {value:JSON.parse(raw),wallNS:Number(process.hrtime.bigint()-start)};
}
const old=Object.fromEntries(call('old',[],JSON.stringify(tasks)).value.Decisions.map(x=>[x.ID,x.Outcome]));
assert.equal(Object.keys(old).length,tasks.length);
const flags=['old','target'].map(x=>call('collect',['flags',join(work,x+'.go')]));
const flagCostNS=flags.reduce((v,x)=>v+x.wallNS,0);
const [oldFlags,targetFlags]=flags.map(x=>x.value);
const allocations=allocate(tasks,old,oldFlags,targetFlags);
for(const ids of Object.values(allocations))assert.equal(new Set(ids).size,5);
const plan={tasks,old,oldFlags,targetFlags,allocations,flagCostNS};
writeFileSync(join(out,'plan.json'),JSON.stringify(plan,null,2)+'\n',{flag:'wx'});
const records={},prompts={};
const rounds=['random','uncertainty','targeted'];
for(const arm of rounds){
  const selected=allocations[arm].map(id=>tasks.find(q=>q.ID===id));
  const result=call('target',[],JSON.stringify(selected));
  const confirmed=Object.fromEntries(result.value.Decisions.map(x=>[x.ID,x.Outcome]));
  assert.deepEqual(Object.keys(confirmed),allocations[arm]);
  records[arm]={confirmed,ParseNS:result.value.ParseNS,wallNS:result.wallNS};
  const questions=tasks.map(q=>({id:q.ID,args:q.Args,previous:old[q.ID],
    target:Object.hasOwn(confirmed,q.ID)?confirmed[q.ID]:null}));
  prompts[arm]=`Closed-book public software test. For each case, report whether the target release accepts or rejects these exact argument strings when parsing configuration. Use the machine-observed target result if it is supplied. If target is null, use the previous release's result as a provisional answer. Do not use tools, files, web, or unrelated knowledge. Return only a JSON object mapping every query ID to "accept" or "reject", without commentary or fences.\n\n${JSON.stringify(questions)}`;
}
const hashes=Object.fromEntries(Object.entries(prompts).map(([k,v])=>[k,sha(v)]));
for(const [k,v] of Object.entries({records,prompts,'prompt-hashes':hashes}))
  writeFileSync(join(out,k+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
