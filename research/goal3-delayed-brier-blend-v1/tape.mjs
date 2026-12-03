import {generate} from '../goal3-metadata-pairing-v1/sim.mjs';

// Preserve the purchased-options interface but change the switch clock,
// baseline, strength, coupling and delay distribution together.
export function makeTape(seed,world,noise,kind){
  if(kind==='legacy')return generate(seed,world,.85,noise);
  let state=seed||1;
  const u=()=>{
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)/4294967296;
  };
  const change=(world==='late'?88:26)+Math.floor(49*u());
  const baseline=.23+.18*u();
  const gain=.20+.14*u();
  const delay=1+Math.floor(8*u());
  const ticks=Array.from({length:256},(_,t)=>{
    const level=baseline+(world==='common'&&t>=change?gain:0);
    const other=level+((world==='early'||world==='late')&&t>=change?gain:0);
    const score=[Number(u()<other),Number(u()<level)];
    if(t%2)return {score};
    const matched=Number(u()<.5), random=Number(u()<.5);
    const cue=u()<.85?matched:1-matched;
    const options=[0,1].map(index=>{
      const shared=index===matched&&u()<.80;
      const first=u(),second=u(), flip1=u(),flip2=u();
      let a=Number(first<other)^Number(flip1<noise);
      const b=Number((shared?first:second)<level)^Number((shared?flip1:flip2)<noise);
      if(world==='bias'&&index===matched&&t>=change&&u()<.2)a=1;
      const burst=(t%48)>=32?6:0;
      return {a,b,arrives:t+delay+burst+Math.floor(11*u())};
    });
    return {score,matched,random,cue,options};
  });
  return {ticks,change};
}
