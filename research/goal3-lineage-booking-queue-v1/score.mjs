import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
function q(xs,p){return xs.length?xs.toSorted((a,b)=>a-b)[Math.ceil(p*xs.length)-1]:null;}
const all=[];
for(const build of ['ordinary','race']){
 const raw=readFileSync(join(process.argv[2],build+'.txt'),'utf8');
 assert(raw.includes('\nPASS\n'));
 const rows=raw.split('\n').filter(s=>s.startsWith('BOOKING_WAVE ')).map(s=>JSON.parse(s.slice('BOOKING_WAVE '.length)));
 assert.equal(rows.length,36);
 for(const w of rows){
  assert.equal(w.Offered,96);assert.equal(w.Booked+w.Refused,96);
  assert.equal(w.OfferNS.length,w.Booked);assert.equal(w.QueueNS.length,w.Booked);
  assert.equal(w.CollectNS.length,w.Groups);assert.equal(w.CommitNS.length,w.Groups);
  assert.equal(w.Timely,w.OfferNS.filter(x=>x<=2000000).length);
  assert(w.MaxGroup<=(w.Policy==='single'?1:8));
 }
 for(const shape of ['paced','burst','pressure']){
  const arms={};
  for(const policy of ['single','ready','gather']){
   const set=rows.filter(r=>r.Shape===shape&&r.Policy===policy);
   assert.equal(set.length,4);
   const vals=k=>set.flatMap(r=>r[k]),sum=k=>set.reduce((s,x)=>s+x[k],0);
   arms[policy]={booked:sum('Booked'),timely:sum('Timely'),refused:sum('Refused'),meanGroup:sum('Booked')/sum('Groups'),
    offerP95:q(vals('OfferNS'),.95),offerP99:q(vals('OfferNS'),.99),
    queueP95:q(vals('QueueNS'),.95),collectP95:q(vals('CollectNS'),.95),commitP95:q(vals('CommitNS'),.95)};
  }
  all.push({build,shape,arms});
 }
}
console.log(JSON.stringify({cells:all},null,2));
