import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {allocate,sha} from './priority.mjs';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const read=name=>readFileSync(join(dir,name),'utf8');
const raw=read('plan.json'),p=JSON.parse(raw),labels=JSON.parse(read('labels.json'));
assert.equal(labels.PlanSHA,sha(raw));
const truth=Object.fromEntries(labels.Decisions.map(x=>[x.ID,x.Outcome]));
assert.deepEqual(Object.keys(truth),p.tasks.map(q=>q.ID));
assert.deepEqual(p.allocations,allocate(p.tasks,p.old,p.oldFlags,p.targetFlags));
const records=JSON.parse(read('records.json')),prompts=JSON.parse(read('prompts.json')),hashes=JSON.parse(read('prompt-hashes.json'));
const arms=['random','uncertainty','targeted'];
for(const arm of arms){
  const rec=records[arm];
  assert.deepEqual(Object.keys(rec.confirmed),p.allocations[arm]);
  assert.equal(Object.keys(rec.confirmed).length,5);
  for(const [k,v] of Object.entries(rec.confirmed))assert.equal(v,truth[k]);
  assert.equal(sha(prompts[arm]),hashes[arm]);
  const questions=JSON.parse(prompts[arm].split('\n\n')[1]);
  assert.deepEqual(questions,p.tasks.map(q=>({id:q.ID,args:q.Args,previous:p.old[q.ID],
    target:Object.hasOwn(rec.confirmed,q.ID)?rec.confirmed[q.ID]:null})));
}
const oldCorrect=p.tasks.filter(q=>p.old[q.ID]===truth[q.ID]).length;
const mismatches=p.tasks.filter(q=>p.old[q.ID]!==truth[q.ID]).map(q=>q.ID);
const rescues=Object.fromEntries(arms.map(arm=>[arm,p.allocations[arm].filter(k=>mismatches.includes(k)).length]));
const responses=JSON.parse(read('responses.json'));
assert.equal(responses.length,6);
const scores=responses.map(r=>{
  assert.ok(arms.includes(r.arm)&&(r.replica===0||r.replica===1));
  let a;
  try{if(r.status==='completed')a=JSON.parse(r.response);}catch{}
  if(!a||Array.isArray(a)||typeof a!=='object'||Object.keys(a).length!==p.tasks.length||
     !p.tasks.every(q=>Object.hasOwn(a,q.ID)))a=null;
  let correct=0,wrong=0,invalid=0;
  for(const q of p.tasks){
    if(a?.[q.ID]===truth[q.ID])correct++;
    else if(a?.[q.ID]==='accept'||a?.[q.ID]==='reject')wrong++;
    else invalid++;
  }
  return {arm:r.arm,replica:r.replica,correct,wrong,invalid};
});
const gates=[0,1].map(replica=>{
  const d=Object.fromEntries(scores.filter(s=>s.replica===replica).map(s=>[s.arm,s]));
  assert.equal(Object.keys(d).length,3);
  return {better:d.targeted.correct>d.random.correct&&d.targeted.correct>d.uncertainty.correct,
    noHarm:d.targeted.wrong+d.targeted.invalid<=mismatches.length};
});
const rounds=JSON.parse(read('cost-repeat.json'));
assert.equal(rounds.length,12);
const ranges=xs=>{
  const s=xs.sort((a,b)=>a-b);
  assert.ok(s.every(x=>x>0));
  return {median:(s[5]+s[6])/2,max:s[11]};
};
const repeatedCosts=Object.fromEntries(arms.map(a=>[a,{
  ParseNS:ranges(rounds.map(r=>r[a].ParseNS)),WallNS:ranges(rounds.map(r=>r[a].WallNS))
}]));
console.log(JSON.stringify({cases:p.tasks.length,oldCorrect,mismatches,rescues,
  expectedUniformRescues:5*mismatches.length/p.tasks.length,scores,gates,
  flagCostNS:p.flagCostNS,costs:Object.fromEntries(arms.map(k=>[k,{parseNS:records[k].ParseNS,wallNS:records[k].wallNS}])),
  repeatedCosts,direct:{parseNS:labels.ParseNS,wallNS:labels.WallNS},
  pilotPass:gates.every(x=>x.better&&x.noHarm)},null,2));
