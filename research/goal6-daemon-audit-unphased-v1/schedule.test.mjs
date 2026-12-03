import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {seeds,tick} from './schedule.mjs';

const counts={capture:240,recall:600,audit:72,rotate:10};
test('preserves block budgets and changes offsets',()=>{
  for(const seed of seeds)for(let block=0;block<4;block++)for(const [op,n] of Object.entries(counts)){
    const xs=Array.from({length:n},(_,j)=>tick(seed,block,j,op));
    assert.ok(xs.every(t=>Number.isInteger(t)&&t>=0&&t<6000),`${seed}/${block}/${op}`);
    if(op==='audit'){
      const burst=(seed+block)%2===1;
      assert.equal(new Set(xs).size,n);
      for(let j=1;j<n;j++){
        assert.ok(xs[j]>xs[j-1]);
        if(!burst)assert.ok(xs[j]-xs[j-1]>=41);
        else if(j%3!==0)assert.equal(xs[j]-xs[j-1],6);
      }
    }
  }
  assert.notDeepEqual(seeds.map(s=>tick(s,0,3,'audit')),[253,253]);
});
test('does not accept the earlier schedule as confirmation',()=>{
  const old=fileURLToPath(new URL('../goal6-daemon-audit-reserve-v1',import.meta.url));
  const score=fileURLToPath(new URL('score.mjs',import.meta.url));
  const r=spawnSync(process.execPath,[score,old],{encoding:'utf8'});
  assert.notEqual(r.status,0);
  assert.match(r.stderr,/unexpected schedule seed/);
});
