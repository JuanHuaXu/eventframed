import assert from 'node:assert/strict';

function pmf(n,k,p){
  let choose=1;
  for(let i=1;i<=k;i++)choose*=((n+1-i)/i);
  return choose*p**k*(1-p)**(n-k);
}

// At a known change point with independent samples and constant return
// rates, fewer returns give a monotone likelihood ratio for p1 < p0.
export function fixedPower(n,p0,p1,alpha){
  assert(Number.isInteger(n)&&n>=0&&n<=64);
  assert(0<alpha&&alpha<1&&0<=p1&&p1<p0&&p0<1);
  let size=0,power=0;
  for(let k=0;k<=n;k++){
    const mass=pmf(n,k,p0), alt=pmf(n,k,p1);
    if(size+mass>alpha){
      const fraction=Math.max(0,(alpha-size)/mass);
      return {rejectAtMost:k-1,boundaryReturns:k,boundaryProbability:fraction,deterministicSize:size,
        deterministicPower:power,randomizedPower:power+alt*fraction};
    }
    size+=mass;power+=alt;
  }
  throw new Error('unreachable binomial threshold');
}

function update(cap,step,logTerms,returned,p0,q){
  const logFactor=Math.log(returned?q/p0:(1-q)/(1-p0));
  const terms=logTerms.map((x,i)=>i<step?x+logFactor:x);
  assert.equal(terms.length,cap);
  return terms;
}

export function exact({ticks=12,cap,shift,p0,q,endRate,initialRate=p0,policy,alpha=.05}){
  assert(Number.isInteger(cap)&&cap>=1&&cap<=ticks&&Number.isInteger(shift)&&shift>=0);
  assert(['periodic','burst'].includes(policy));
  assert(0<q&&q<p0&&p0<1&&initialRate>=0&&initialRate<=1&&endRate>=0&&endRate<=1);
  const cadence=new Set(Array.from({length:cap},(_,i)=>Math.floor(i*ticks/cap)));
  const totals={mass:0,alarms:0,early:0,after:0,meanAttempts:0,meanPostAttempts:0,noPost:0,
    maxAttempts:0,maxPathE:0};
  function visit(t,i,afterAttempts,until,logs,first,weight){
    if(weight===0)return;
    if(t===ticks||i===cap||first!==null){
      totals.mass+=weight;
      totals.alarms+=first===null?0:weight;
      totals.early+=first!==null&&first<shift?weight:0;
      totals.after+=first!==null&&first>=shift?weight:0;
      totals.meanAttempts+=i*weight;
      totals.meanPostAttempts+=afterAttempts*weight;
      totals.noPost+=afterAttempts===0?weight:0;
      totals.maxAttempts=Math.max(totals.maxAttempts,i);
      return;
    }
    // The burst is armed solely from a prior paid nonreturn. It can
    // replace later sentinels but never borrow beyond the same cap.
    if(!cadence.has(t)&&!(policy==='burst'&&t<=until)){
      visit(t+1,i,afterAttempts,until,logs,first,weight);
      return;
    }
    const p=t<shift?initialRate:endRate;
    for(const returned of [false,true]){
      const nextWeight=weight*(returned?p:1-p);
      if(nextWeight===0)continue;
      const updated=update(cap,i+1,logs,returned,p0,q);
      const e=updated.reduce((s,x)=>s+Math.exp(x),0)/cap;
      totals.maxPathE=Math.max(totals.maxPathE,e);
      const nextUntil=policy==='burst'&&!returned?Math.max(until,t+2):until;
      visit(t+1,i+1,afterAttempts+Number(t>=shift),nextUntil,updated,e>=1/alpha?t:null,nextWeight);
    }
  }
  visit(0,0,0,-1,Array(cap).fill(0),null,1);
  assert(Math.abs(totals.mass-1)<1e-9);
  return totals;
}
