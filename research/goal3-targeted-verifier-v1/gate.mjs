import assert from 'node:assert/strict';
import {makeTape} from '../goal3-delayed-brier-blend-v1/tape.mjs';
import {increment as bounded} from '../goal3-one-sided-receipt-v1/gate.mjs';

const eps=.03,nativeError=.10,independentError=.025;
const stakes=[.2,.4,.6,.8];
const plans={
  cheap:'CCCCCCCC', full:'F-F-F-F-', hybrid:'TCT-TCT-', rich:'TTC-TT-TT-TT-TT-',
};
export const arms={
  cheap:{plan:'cheap',factor:'bounded'},
  full:{plan:'full',factor:'calibrated'},
  hybrid:{plan:'hybrid',factor:'calibrated'},
  rich:{plan:'rich',factor:'calibrated'},
  richRaw:{plan:'rich',factor:'raw'},
  richThinned:{plan:'rich',factor:'thinned'},
};
export const worlds=['stationary','common','up-early','up-late','down-early','down-late'];
export const channels=['declared','reference-misfit'];
const price={'-':0,C:2,T:3,F:4};

export function calibrated(a,b,eA,eB,sign) {
  const aLow=eA/(1-2*eA), bLow=eB/(1-2*eB);
  const contrast=a/(1-2*eA)-aLow-(b/(1-2*eB)-bLow);
  return (sign*contrast-eps)/(1+aLow+bLow);
}

export function makeScenario(seed,kind,world,channel) {
  const reverse=world.startsWith('down-');
  const alias=world.includes('-')?world.split('-')[1]:world;
  const orig=makeTape(seed,alias,0,kind);
  let state=(seed^0xab121e3b)||1;
  const u=()=>{
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)/4294967296;
  };
  const ticks=orig.ticks.map(row=>{
    const score=reverse?[row.score[1],row.score[0]]:row.score;
    if(!row.options)return {score};
    const o=row.options[row.cue];
    const [a,b]=reverse?[o.b,o.a]:[o.a,o.b];
    const noisyA=a^Number(u()<nativeError);
    const inflate=u()<.20;
    const nativeB=channel==='declared'?b^Number(u()<nativeError):b&&Number(u()>=.30);
    const independentA=a^Number(u()<independentError);
    const independentB=b^Number(u()<independentError);
    const thinning=Number(u()<(nativeError-independentError)/(1-2*independentError));
    return {score, options:{
      C:{a:noisyA||Number(inflate),b:nativeB,arrives:o.arrives},
      T:{a:independentA,b:nativeB,arrives:o.arrives+4,thinning},
      F:{a:independentA,b:independentB,arrives:o.arrives+4},
    }};
  });
  return {change:orig.change,ticks};
}

function scorePair(receipt,sign,method){
  const {a,b,kind,thinning}=receipt;
  if(kind==='C')return bounded(a,b,.20,sign,'affine');
  if(method==='raw')return sign*(a-b)-eps;
  if(method==='thinned')return calibrated(a^thinning,b,nativeError,nativeError,sign);
  return calibrated(a,b,independentError,kind==='F'?independentError:nativeError,sign);
}

export function replay(tape,arm,stop=tape.ticks.length,trace=true){
  const {plan,factor}=arms[arm];
  const schedule=plans[plan], pending=[], forecasts=[],routes=[];
  const wealth=new Float64Array(8).fill(1);
  let head=0,opportunity=0,spent=0,aSum=1,bSum=1,n=2,post=0,pooled=0,oracleTiming=0,split=-1,direction=0;
  for(let t=0;t<stop;t++){
    while(head<pending.length&&pending[head].arrives<=t){
      const receipt=pending[head++];
      aSum+=receipt.a;
      bSum+=receipt.b;
      n++;
      const up=scorePair(receipt,1,factor),down=scorePair(receipt,-1,factor);
      let left=0,right=0;
      for(let i=0;i<4;i++){
        wealth[i]*=1+stakes[i]*up;
        wealth[4+i]*=1+stakes[i]*down;
        left+=wealth[i];
        right+=wealth[4+i];
      }
      if(split<0&&left+right>=800){
        split=t;
        direction=left>=right?1:-1;
      }
    }
    const row=tape.ticks[t],centre=(aSum+bSum)/(2*n),p=split<0?[centre,centre]:[aSum/n,bSum/n];
    if(trace)forecasts.push(p);
    if(t>=tape.change){
      post+=((p[0]-row.score[0])**2+(p[1]-row.score[1])**2)/2;
      pooled+=((centre-row.score[0])**2+(centre-row.score[1])**2)/2;
      // Scorer-only timing oracle, using the very same paid and settled fit.
      oracleTiming+=((aSum/n-row.score[0])**2+(bSum/n-row.score[1])**2)/2;
    }
    if(row.options){
      const kind=schedule[opportunity++%schedule.length];
      if(kind==='-')continue;
      const {a,b,arrives,thinning}=row.options[kind];
      assert.ok(arrives>t);
      pending.push({a,b,arrives,kind,thinning});
      if(trace)routes.push(kind);
      spent+=price[kind];
    }
  }
  const denom=Math.max(1,stop-tape.change);
  return {forecasts,routes,split,direction,spent,issued:pending.length,settled:head,
    post:post/denom,pooled:pooled/denom,oracleTiming:oracleTiming/denom};
}
