import {exact,fixedPower} from './power.mjs';
const p0=.75,q=.20;
const optimism=[];
for(const n of [0,1,2,3,4,6,8])for(const p of [.1,.2,.4])optimism.push({n,p,...fixedPower(n,p0,p,.05)});
const comparisons=[];
for(const cap of [4,6,8])for(const policy of ['periodic','burst']){
  comparisons.push({cap,policy,null:exact({cap,shift:12,p0,q,endRate:p0,policy})});
  for(const shift of [3,6,9])for(const endRate of [.1,.2,.4])comparisons.push({cap,policy,shift,endRate,
    ...exact({cap,shift,p0,q,initialRate:.91,endRate,policy})});
}
console.log(JSON.stringify({optimism,comparisons},null,2));
