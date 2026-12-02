import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const prior = new URL('../goal8-staged-load-v1/score.mjs',import.meta.url);
let source=readFileSync(prior,'utf8');
for(const [from,to] of [
  ["assert(x.Arm==='staged'?signedCatchupUS>0:signedCatchupUS<=0);","assert(signedCatchupUS>0);"],
  ["['full','staged','staged','full']","['staged','ragged','ragged','staged']"],
  ["for(const build of ['ordinary','race']){", "export function check(onResult){\nfor(const build of ['ordinary','race']){"],
  ["console.log(JSON.stringify({build,arm:x.Arm,","onResult({build,arm:x.Arm,"],
  ["x.CatchupImages<=8}));","x.CatchupImages<=8});"],
]){
  assert.equal(source.split(from).length,2,from);
  source=source.replace(from,to);
}
const scores=[];
const checker=await import('data:text/javascript;base64,'+Buffer.from(source+'\n}').toString('base64'));
checker.check(row=>scores.push(row));
let scoreIndex=0;
for(const build of ['ordinary','race']){
  const log=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
  assert.equal((log.match(/RAGGED_CRASH phase=\w+ SIGKILL/g)??[]).length,3);
  assert.equal((log.match(/RAGGED_EXACT rows=7 hot=unchanged/g)??[]).length,3);
  let fallbacks=[];
  for(const line of log.split('\n')){
    const fallback=line.match(/LAB_IDLE_RAGGED (\d+) (\d+)$/);
    if(fallback)fallbacks.push(fallback.slice(1).map(Number));
    const m=line.match(/STAGED_MIXED_LOAD (.+)$/);
    if(!m)continue;
    const x=JSON.parse(m[1]),score=scores[scoreIndex++];
    assert(score.build===build&&score.arm===x.Arm);
    assert.equal(x.TerminalSizes.length,x.CatchupImages);
    assert(x.TerminalSizes.every(n=>n>=1&&n<=16));
    assert.equal(x.TerminalSizes.reduce((a,b)=>a+b,0),8+x.Retired);
    assert(fallbacks.every(([a,b])=>a>=2&&a<=b&&a+b<=16));
    if(x.Arm==='staged')assert.equal(fallbacks.length,0);
    const frozen=x.TerminalSizes.slice(0,-1).filter(n=>n>=2).sort((a,b)=>a-b);
    const canonical=frozen.some((n,i)=>[2,4,8].includes(n)&&n===frozen[i+1]);
    const bounded=frozen.length>=2&&frozen[0]+frozen[1]<=16;
    console.log(JSON.stringify({...score,terminalSizes:x.TerminalSizes,fallbacks,
      terminalEligibility:canonical?'canonical':bounded?'bounded_only':'no_bounded_pair'}));
    fallbacks=[];
  }
}
assert.equal(scoreIndex,scores.length);
