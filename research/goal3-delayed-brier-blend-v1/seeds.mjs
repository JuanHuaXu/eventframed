import assert from 'node:assert/strict';

const consumed=new Set();
for(const base of [52928471,83641739,163196581,278129413])
  for(let c=0;c<20;c++)
    for(let i=0;i<1024;i++)
      consumed.add(Math.imul(base+4096*c+i,0x21f0aaad)>>>0);

export function seeds(cell,n){
  assert.ok(cell>=0&&cell<20&&n<=1024);
  const distinct=[];
  for(let i=0;distinct.length<n&&i<4096;i++){
    const x=Math.imul(49597351+4096*cell+i,0x297a2d39)>>>0;
    if(x!==0&&!consumed.has(x))distinct.push(x);
  }
  assert.equal(distinct.length,n);
  return distinct;
}
