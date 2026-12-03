import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixedBlendRecoveryCeiling} from './bounds.mjs';

test('symmetric two-point forecasts attain the bounded variance gain',()=>{
  const low=.395,high=.415,width=high-low,y=[0,1];
  const a=[low,high],b=[high,low];
  const risk=p=>p.reduce((n,x,i)=>n+(x-y[i])**2,0)/2;
  const mixture=a.map((x,i)=>(x+b[i])/2);
  const reference=.006;
  const base=.26;
  const ceiling=fixedBlendRecoveryCeiling(
    // The best component can be better than the weighted component risk.
    (base-Math.min(risk(a),risk(b)))/reference,reference,width);
  assert.ok((base-risk(mixture))/reference<=ceiling);
  const meanComponent=(risk(a)+risk(b))/2;
  assert.ok(Math.abs(meanComponent-risk(mixture)-width*width/4)<1e-12);
});
