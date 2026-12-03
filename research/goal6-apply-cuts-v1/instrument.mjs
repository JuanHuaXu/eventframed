import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const path=process.argv[2];
let code=readFileSync(path,'utf8');
function transform(name,edit){
  const anchor='\nfunc (s *Store) '+name+'(';
  assert.equal(code.split(anchor).length,2,name);
  const start=code.indexOf(anchor)+1,end=code.indexOf('\nfunc ',start);
  assert(end>start,name);
  code=code.slice(0,start)+edit(code.slice(start,end))+code.slice(end);
}
function one(src,a,b){assert.equal(src.split(a).length,2,a);return src.replace(a,b);}
transform('ApplyBayesianOutcome',fn=>{
  const marker='\tdefer s.writeMu.Unlock()\n';
  const end=fn.indexOf(marker)+marker.length;
  assert(end>=marker.length);
  const wrap=one(fn.slice(0,end),'\ts.writeMu.Lock()\n\tdefer s.writeMu.Unlock()',
    '\tt,_:=ctx.Value(labStockTimingKey{}).(*LabBatchTiming)\n\tvar asked time.Time\n'+
    '\tif t!=nil{asked=time.Now()}\n\ts.writeMu.Lock()\n\tdefer s.writeMu.Unlock()\n'+
    '\tif t!=nil{locked:=time.Now();t.WaitNS=locked.Sub(asked).Nanoseconds();defer func(){t.HoldNS=time.Since(locked).Nanoseconds()}()}')+
    '\treturn s.labApplyOrdered(ctx,LabOutcome{request,posteriorKey,parentPosteriorKey,digest,weight,changePolicy,groupPolicy,residualObservation,residualPolicy})\n}\n\n';
  let body=fn.slice(end);
  body=body.replaceAll('s.snapshot','s.labOutcomeSnapshot(ctx)');
  body=one(body,'s.labOutcomeSnapshot(ctx) = next','s.labSetOutcomeSnapshot(ctx,next)');
  body=one(body,'s.bayesian.Get(ctx,','s.labOutcomeGet(ctx,');
  body=one(body,'s.db.WithTx(ctx, func(tx libra.Tx)','s.labOutcomeTx(ctx, func(tx labWriteSet)');
  return wrap+'func(s *Store) labApplyOrdered(ctx context.Context, job LabOutcome)(store.BayesianOutcomeResult,error){\n'+
    'request,posteriorKey,parentPosteriorKey,digest,weight,changePolicy,groupPolicy,residualObservation,residualPolicy:=job.Request,job.Posterior,job.Parent,job.Digest,job.Weight,job.Change,job.Group,job.Observation,job.Residual\n'+body;
});
for(const name of ['getResidualRecord','getBayesianPosterior','antiPigeonGroup']){
  transform(name,fn=>{
    assert.equal(fn.split('s.bayesian.Get(ctx,').length,name==='antiPigeonGroup'?3:2);
    return fn.replaceAll('s.bayesian.Get(ctx,','s.labOutcomeGet(ctx,');
  });
}
writeFileSync(path,code);
