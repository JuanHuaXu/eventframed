import assert from 'node:assert/strict';
import {measure as baseMeasure} from '../goal8-daemon-fixed-read-v1/schedule.mjs';
import {verifySearch as verifyPinned} from '../goal8-daemon-native-read-v1/schedule.mjs';
export * from '../goal8-daemon-fixed-read-v1/schedule.mjs';

export const seeds=[39140359,83374757];
export const suffix=['phase00','phase00','phase11','phase11'].map((p,k)=>
  `large-asof-${p}-checkpoint-reserve-fixed${k%2?'-cut':''}-boot`);
export const measureKey='cut';
export function verifySearch(r,k){
  verifyPinned(r,1);
  const q=r.NativeBefore.CutReceipt;
  const journals=r.Offers.filter(o=>o.Op==='audit'&&o.Code===200).length;
  if(k%2){
    assert.ok(q.Armed>=1&&q.Advances>0&&q.Accepted>=q.Durable&&
      q.Durable>=Math.ceil(.95*journals)&&q.Durable<=journals,JSON.stringify(q));
  }else assert.ok(Object.values(q).every(v=>v===0));
  assert.ok(r.Offers.every(o=>o.Probe==null));
}
export const measure=r=>({...r.NativeBefore.CutReceipt,pinned:baseMeasure(r)});
