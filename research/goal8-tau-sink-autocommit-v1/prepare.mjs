import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(file,fn){writeFileSync(file,fn(readFileSync(file,'utf8')));}
function one(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b);}
const ledger='completionlab/ledger.go';
edit(ledger,s=>{
 s=one(s,'cursor int64','cursor int64\n fastAck bool\n issueCache map[key]durableIssue');
 s=one(s,'return errors.New("issue body conflict")\n\t}',`return errors.New("issue body conflict")
 }
 if l.issueCache!=nil&&len(l.issueCache)<labIssueCacheCap{l.issueCache[x.key]=got}`);
 s=one(s,'x,err:=l.load(ctx,k)',`x,ok:=l.issueCache[k]
 if ok{return l.probe(ctx,source,x,barrier)}
 x,err:=l.load(ctx,k)`);
 s=one(s,'if barrier!=nil{barrier("read")}\n\ttx,err:=l.db.BeginTx(ctx,nil)',`
 if barrier!=nil{barrier("read")}
 if trace,_:=ctx.Value(ackProbeKey{}).(*ackProbeTrace); trace!=nil{
  trace.start=time.Now()
  defer func(){trace.end=time.Now()}()
 }
 if l.fastAck{return l.ackAutocommit(ctx,x,digest,barrier)}
 tx,err:=l.db.BeginTx(ctx,nil)`);
 return s;
});
edit('completionlab/ledger_test.go',s=>{
 s=one(s,'defer l.db.Close()\n\t_,err:=l.hint',`defer l.db.Close()
 l.fastAck=os.Getenv("EF_ACK_FAST")=="yes"
 _,err:=l.hint`);
 s=one(s,'journal,path,cut string)', 'journal,path,cut string,fast bool)');
 s=one(s,'cmd.Stderr=os.Stderr','if fast{cmd.Env=append(cmd.Env,"EF_ACK_FAST=yes")}\n cmd.Stderr=os.Stderr');
 s=one(s,'func TestDurableAckAcrossObserverDeath(t *testing.T) {\n\tfor _,cut:=range []string{"read","staged","committed"} {',`
func TestDurableAckAcrossObserverDeath(t *testing.T) {
 ackCuts(t,false,[]string{"read","staged","committed"})
}
func TestFastAckAcrossObserverDeath(t *testing.T){
 ackCuts(t,true,[]string{"read","committed"})
}
func ackCuts(t *testing.T, fast bool, cuts []string) {
 for _,cut:=range cuts {`);
 s=one(s,'killAt(t,journal,path,cut)','killAt(t,journal,path,cut,fast)');
 s=one(s,'l=ledgerAt(t,path)\n\t\t\tdefer l.db.Close()', 'l=ledgerAt(t,path)\n l.fastAck=fast\n defer l.db.Close()');
 return s;
});
edit('completionlab/loaded_test.go',s=>{
 const first=s.indexOf('func TestTauForecastLoadedV2('),end=s.indexOf('func runLoaded(',first);
 assert.ok(first>=0&&end>first);
 s=one(s,s.slice(first,end),`func TestTauSink(t *testing.T){
 for block:=range 4{
  for _,world:=range []string{"stable","delayed"}{
   arms:=[]string{"fixed","autocommit","cached"}
   for pos:=range arms{
    arm:=arms[(block+pos)%len(arms)]
    t.Run(fmt.Sprintf("%d/%s/%s",block,world,arm),func(t *testing.T){runLoaded(t,block,world,arm,12)})
   }
  }
 }
}

`);
 s=one(s,'defer l.db.Close()','defer l.db.Close()\n l.fastAck=arm!="fixed"\n if arm=="cached"{l.issueCache=make(map[key]durableIssue,labIssueCacheCap)}');
 s=one(s,'checks:=0',`type sinkProbeRow struct{
  Index int
  Duration,AckNS int64
  Ack bool
 }
 sinkProbes:=make([]sinkProbeRow,0,320)
 checks:=0`);
 s=one(s,'ready,err:=l.hint(ctx,source,manifest[check.index].key,nil)',`
 var ack ackProbeTrace
 probeCtx:=context.WithValue(ctx,ackProbeKey{},&ack)
 ready,err:=l.hint(probeCtx,source,manifest[check.index].key,nil)
 sinkProbes=append(sinkProbes,sinkProbeRow{check.index,time.Since(begin).Nanoseconds(),ack.end.Sub(ack.start).Nanoseconds(),ready})`);
 return one(s,'"observation":func()','"sinkProbes":sinkProbes,"observation":func()');
});
