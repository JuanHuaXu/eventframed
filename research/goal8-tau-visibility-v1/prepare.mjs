import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file='completionlab/loaded_test.go';
let src=readFileSync(file,'utf8');
function one(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b);}
one('"time"','"time"\n libra "github.com/xDarkicex/libravdb/libravdb"');
const first=src.indexOf('func TestTauForecastLoadedV2('),end=src.indexOf('func runLoaded(',first);
assert.ok(first>=0&&end>first);
one(src.slice(first,end),`func TestTauVisibility(t *testing.T){
 for block:=range 4{
  for _,world:=range []string{"stable","delayed"}{
   arms:=[]string{"fixed","forecast","fixed-trace","forecast-trace"}
   for _,pos:=range []int{0,1,3,2}{
    arm:=arms[(block+pos)%len(arms)]
    t.Run(fmt.Sprintf("%d/%s/%s",block,world,arm),func(t *testing.T){runLoaded(t,block,world,arm,12)})
   }
  }
 }
}

`);
one('defer cancel()','defer cancel()\n traced:=arm=="fixed-trace"||arm=="forecast-trace"\n libra.LabSetVisibility(traced)\n defer libra.LabSetVisibility(false)\n policy:=arm\n if traced{policy=arm[:len(arm)-6]}');
one('plannedSlots(arm,i%2)','plannedSlots(policy,i%2)');
one('checks:=0',`type probeRow struct{
 Index,Offset int
 Start,ReadStart,ReadEnd,End int64
 Found,Ack bool
 }
 probes:=make([]probeRow,0,320)
 checks:=0`);
one('ready,err:=l.hint(ctx,source,manifest[check.index].key,nil)',`probeCtx:=ctx
 var read probeTiming
 if traced{probeCtx=context.WithValue(ctx,probeTimingKey{},&read)}
 ready,err:=l.hint(probeCtx,source,manifest[check.index].key,nil)
 if traced{
  if read.start.IsZero()||read.end.IsZero(){t.Fatal("probe skipped its journal lookup")}
  probes=append(probes,probeRow{check.index,check.offset,begin.Sub(start).Nanoseconds(),
   read.start.Sub(start).Nanoseconds(),read.end.Sub(start).Nanoseconds(),time.Since(start).Nanoseconds(),read.found,ready})
 }`);
one('var boundaries [loadedJobs]uint64',`var boundaries [loadedJobs]uint64
 var windows [loadedJobs][2]int64`);
one('boundaries[i]=boundary',`boundaries[i]=boundary
 if traced{
  lo,hi,lsn,ok:=libra.LabVisibility(x.id())
  if !ok||lsn!=boundary||lo.IsZero()||hi.Before(lo){t.Fatal("visibility witness",i,boundary,lsn,ok)}
  windows[i]=[2]int64{lo.Sub(start).Nanoseconds(),hi.Sub(start).Nanoseconds()}
 }`);
one('"observation":func()', '"probes":probes,"windows":windows,"observation":func()');
writeFileSync(file,src);

const ledger='completionlab/ledger.go';
let l=readFileSync(ledger,'utf8');
const anchor='entry,err:=source.GetBayesianJournal(ctx,x.tenant,x.id())';
assert.equal(l.split(anchor).length,2);
l=l.replace(anchor,()=>`trace,_:=ctx.Value(probeTimingKey{}).(*probeTiming)
 if trace!=nil{trace.start=time.Now()}
 entry,err:=source.GetBayesianJournal(ctx,x.tenant,x.id())
 if trace!=nil{trace.end=time.Now();trace.found=err==nil}`);
l+=`
type probeTimingKey struct{}
type probeTiming struct{start,end time.Time;found bool}
`;
writeFileSync(ledger,l);
