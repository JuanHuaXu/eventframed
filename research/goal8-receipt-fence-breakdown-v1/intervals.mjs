import assert from 'node:assert/strict';

// Times are interior markers, not a reconstruction of semaphore queue state.
export function partitionWait(lo,hi,holders){
  assert.ok(lo<=hi);
  const result={capture:0,backup:0,reader:0,uncovered:0};
  if(lo===hi)return result;
  const cuts=[[lo,null,0],[hi,null,0]];
  for(const {start,end,kind} of holders){
    assert.ok(start<=end&&['capture','backup','reader'].includes(kind));
    const a=Math.max(lo,start),b=Math.min(hi,end);
    if(a<b)cuts.push([a,kind,1],[b,kind,-1]);
  }
  cuts.sort((a,b)=>a[0]-b[0]);
  const active={capture:0,backup:0,reader:0};
  let prior=lo;
  for(let i=0;i<cuts.length;){
    const at=cuts[i][0];
    if(at>prior){
      assert.ok(active.capture+active.backup<=1);
      assert.ok(!((active.capture||active.backup)&&active.reader));
      const kind=active.capture?'capture':active.backup?'backup':active.reader?'reader':'uncovered';
      result[kind]+=at-prior;
    }
    while(i<cuts.length&&cuts[i][0]===at){
      const [,key,delta]=cuts[i++];
      if(key)active[key]+=delta;
    }
    prior=at;
  }
  assert.deepEqual(active,{capture:0,backup:0,reader:0});
  assert.equal(Object.values(result).reduce((a,b)=>a+b,0),hi-lo);
  return result;
}
