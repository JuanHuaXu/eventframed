import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {FundedTree,rates,stakes} from '../goal3-funded-prefix-v1/funded.mjs';
import {calibrated,makeScenario,worlds} from '../goal3-targeted-verifier-v1/gate.mjs';
import {seeds} from '../goal3-delayed-brier-blend-v1/seeds.mjs';

const e=.025,width=64,weights=stakes(width),single=new Float64Array(width);
single[0]=1;
const reserve=new Float64Array(width+1);
for(let i=width-1;i>=0;i--)reserve[i]=reserve[i+1]+weights[i];
export const policies=['incumbent','singleRates','fundedFIFO','fundedPrefix'];
export const releases=['ordinary','blocked','nonreturn'];
const bound=(a,b,rate,sign)=>1+rate*calibrated(a,b,e,e,sign);

export function independentTape(seed,kind,world,release){
  const {ticks,change}=makeScenario(seed,kind,world,'declared');
  return {change,ticks:ticks.map(({score,options},t)=>{
    if(t%4!==0)return {score};
    const r=options.F, index=t/4;
    const extra=release==='blocked'&&index%16===3?28:0;
    const arrives=release==='nonreturn'&&index===10?Infinity:r.arrives+extra;
    return {score,issue:{a:r.a,b:r.b,arrives}};
  })};
}

function matrix(policy){
  const rateGrid=policy==='incumbent'?[.2,.4,.6,.8]:rates;
  return [1,-1].flatMap(sign=>rateGrid.map(rate=>({
    sign,rate,value:0,weights:policy.startsWith('funded')?weights:single,
    tree:policy==='fundedPrefix'?new FundedTree(weights):null,
  })));
}

function crossing(accounts,ends,untouched=0){
  for(const end of ends){
    let up=0,down=0;
    for(const a of accounts){
      const v=a.tree?a.tree.value(end):a.value+untouched;
      if(a.sign===1)up+=v;else down+=v;
    }
    if((up+down)/accounts.length>=100)return up>=down?1:-1;
  }
  return 0;
}

export function replay(tape,policy,stop=tape.ticks.length,trace=true,fitReleased=false){
  assert.ok(policies.includes(policy));
  const accounts=matrix(policy), observeTree=policy==='fundedPrefix', issued=[], arrivals=new Map(), forecasts=[];
  let head=0,aSum=1,bSum=1,count=2,post=0,pooled=0,oracle=0,split=-1,direction=0;
  for(let t=0;t<stop;t++){
    for(const i of arrivals.get(t)??[]){
      const r=issued[i];
      r.released=true;
      if(fitReleased){aSum+=r.a;bSum+=r.b;count++;}
      if(observeTree)for(const a of accounts)a.tree.set(i,bound(r.a,r.b,a.rate,a.sign));
    }
    while(head<issued.length&&issued[head].released){
      const r=issued[head];
      if(!fitReleased){aSum+=r.a;bSum+=r.b;count++;}
      if(!observeTree){
        for(const a of accounts)a.value=(a.value+a.weights[head])*bound(r.a,r.b,a.rate,a.sign);
      }
      head++;
      if(split<0){
        // Exact contiguous checkpoints are common to both funded policies.
        const sign=crossing(accounts,[head],policy==='fundedFIFO'?reserve[head]:0);
        if(sign){split=t;direction=sign;}
      }
    }
    if(observeTree&&split<0){
      const ends=[...new Set([head,...[0,8,32].map(lag=>Math.max(0,issued.length-lag))])];
      const sign=crossing(accounts,ends);
      if(sign){split=t;direction=sign;}
    }
    const row=tape.ticks[t],centre=(aSum+bSum)/(2*count),a=aSum/count,b=bSum/count;
    const p=split<0?[centre,centre]:[a,b];
    if(trace)forecasts.push(p);
    if(t>=tape.change){
      post+=((p[0]-row.score[0])**2+(p[1]-row.score[1])**2)/2;
      pooled+=((centre-row.score[0])**2+(centre-row.score[1])**2)/2;
      oracle+=((a-row.score[0])**2+(b-row.score[1])**2)/2;
    }
    if(row.issue){
      const r=row.issue,index=issued.length;
      assert.ok(r.arrives>t);
      issued.push({...r,released:false});
      if(observeTree)for(const a of accounts){
        const minimum=bound(a.sign===1?0:1,a.sign===1?1:0,a.rate,a.sign);
        a.tree.set(index,minimum);
      }
      if(Number.isFinite(r.arrives)){
        const same=arrivals.get(r.arrives)??[];
        same.push(index);
        arrivals.set(r.arrives,same);
      }
    }
  }
  const denom=Math.max(1,stop-tape.change);
  return {issued:issued.length,cost:4*issued.length,settled:head,fitCount:count-2,split,direction,forecasts,
    post:post/denom,pooled:pooled/denom,oracle:oracle/denom};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const used=new Set(Array.from({length:20},(_,i)=>seeds(i,1024)).flat());
  for(const [base,mult,count] of [[775389641,0x1a6fda7b,100000],[619271983,0x5bd1e995,26000]])
    for(let i=0;i<count;i++)used.add(Math.imul(base+i,mult)>>>0);
  const cells=[],n=1024;
  const diagnostic=process.env.EF_RELEASED_FIT_DIAGNOSTIC==='1';
  const avg=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
  function estimate(xs){
    const point=avg(xs),w=1.96*Math.sqrt(avg(xs.map(x=>(x-point)**2))/(xs.length-1));
    return {point,ci:[point-w,point+w]};
  }
  let cursor=0;
  for(const kind of ['legacy','jittered'])for(const release of releases)for(const world of worlds){
    const sign=world.startsWith('up-')?1:world.startsWith('down-')?-1:0;
    const rows=[],cost=Object.fromEntries(policies.map(p=>[p,0]));
    for(let i=0;i<n;i++){
      let seed;
      do{seed=Math.imul(9887191+cursor++,0x76d18ab5)>>>0;}while(seed===0||used.has(seed));
      used.add(seed);
      if(diagnostic&&release!=='nonreturn')continue;
      const tape=independentTape(seed,kind,world,release), arms={};
      for(let j=0;j<policies.length;j++){
        const p=policies[(i+j)%policies.length],start=process.hrtime.bigint();
        arms[p]=replay(tape,p,256,false,diagnostic);
        cost[p]+=Number(process.hrtime.bigint()-start);
        assert.equal(arms[p].issued,64);
        assert.equal(arms[p].cost,256);
        if(diagnostic){
          const ordered=replay(tape,p,256,false);
          assert.equal(arms[p].split,ordered.split);
          assert.equal(arms[p].direction,ordered.direction);
          assert.equal(arms[p].settled,ordered.settled);
        }
      }
      for(const p of policies){
        assert.equal(arms[p].settled,arms.incumbent.settled);
        assert.equal(arms[p].pooled,arms.incumbent.pooled);
      }
      rows.push({arms,change:tape.change});
    }
    if(diagnostic&&release!=='nonreturn')continue;
    const stats=Object.fromEntries(policies.map(p=>{
      const valid=({arms,change})=>sign!==0&&arms[p].split>=change&&arms[p].direction===sign;
      return [p,{
        correct:rows.filter(valid).length,
        falseAlert:rows.filter(x=>x.arms[p].split>=0&&!valid(x)).length,
        restrictedDelay:avg(rows.map(x=>valid(x)?x.arms[p].split-x.change:256-x.change)),
        brierVsPooled:estimate(rows.map(x=>x.arms[p].post-x.arms[p].pooled)),
        brierVsIncumbent:estimate(rows.map(x=>x.arms[p].post-x.arms.incumbent.post)),
        oracleVsPooled:estimate(rows.map(x=>x.arms[p].oracle-x.arms[p].pooled)),
        fitted:avg(rows.map(x=>x.arms[p].fitCount)),
        meanNS:cost[p]/n
      }];
    }));
    cells.push({kind,release,world,sign,n,stats});
  }
  console.log(JSON.stringify({fit:diagnostic?'released':'settled-prefix',cells},null,2));
}
