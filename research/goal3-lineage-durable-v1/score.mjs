import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const costs={1:[],8:[]},raw=readFileSync(process.argv[2],'utf8');
assert(raw.includes('\nPASS\n'));
for(const line of raw.split('\n')){
 const m=/^BOOKING_COST (1|8) (\d+) (\d+) (\d+)$/.exec(line);
 if(!m)continue;
 const [size,count,total,p95]=m.slice(1).map(Number);
 assert.equal(size*count,96);
 costs[size].push({perRoot:total/96,perGroup:total/count,p95});
}
for(const xs of Object.values(costs))assert.equal(xs.length,5);
const med=(xs,k)=>xs.map(x=>x[k]).toSorted((a,b)=>a-b)[2];
console.log(JSON.stringify(Object.fromEntries(Object.entries(costs).map(([size,xs])=>[size,{
 medianRootNS:med(xs,'perRoot'),medianGroupNS:med(xs,'perGroup'),medianP95GroupNS:med(xs,'p95'),runs:xs,
}])),null,2));
