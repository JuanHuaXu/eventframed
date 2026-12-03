import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_PINNED_FENCE_STUDY;
const imp='"github.com/JuanHuaXu/eventframed/internal/labrecall"';
function edit(file,patch){
  let source=readFileSync(file,'utf8');
  patch((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}
if(process.argv[2]!=='apply'){
  const base=process.argv[2],file=join(base,'overlay.mjs');
  writeFileSync(file,readFileSync(file,'utf8')+`
if(process.argv[2]==='apply')await import(${JSON.stringify(pathToFileURL(join(here,'overlay.mjs')).href)});
`);
  edit(join(base,'run.sh'),one=>one('node "$study/score.mjs" "$out" > "$out/summary.json"',''));
}else{
  copyFileSync(join(here,'phase.go.txt'),'internal/labrecall/phase_receipts.go');
  edit('internal/labrecall/probe.go',one=>one('Attempts int',`Attempts int
 PinLookup,PinScan,PinDecode,DecisionWait,DecisionBind int64
 PinCalls,PinBuilds int`));
  edit('internal/store/libravdbstore/research_fixed_read.go',one=>{
    one('"github.com/JuanHuaXu/eventframed/internal/model"',`${imp}\n "github.com/JuanHuaXu/eventframed/internal/model"`);
    one('v,build:=f.acquire(cut)\n if build{v=s.buildPinnedCut(ctx,tenant,cut)}',`probe:=labrecall.Get(ctx)
 lookupStart:=probe.Now()
 v,build:=f.acquire(cut)
 if build{v=s.buildPinnedCut(ctx,tenant,cut)}
 if probe!=nil{probe.PinCalls++;if build{probe.PinBuilds++};probe.PinLookup+=probe.Now()-lookupStart}`);
    one('raw,err:=v.root.Search(ctx,q,want,v)',`scanStart:=probe.Now()
  raw,err:=v.root.Search(ctx,q,want,v)
  if probe!=nil{probe.PinScan+=probe.Now()-scanStart}`);
    one('result=make([]store.SearchResult,len(raw))','decodeStart:=probe.Now()\n  result=make([]store.SearchResult,len(raw))');
    one('result[i].Similarity=float64(r.Score)\n  }','result[i].Similarity=float64(r.Score)\n  }\n  if probe!=nil{probe.PinDecode+=probe.Now()-decodeStart}');
    one('s.writeMu.RLock()\n f.mu.Lock();valid:=','decisionStart:=probe.Now()\n s.writeMu.RLock()\n locked:=probe.Now()\n if probe!=nil{probe.DecisionWait+=locked-decisionStart;defer func(){probe.DecisionBind+=probe.Now()-locked}()}\n f.mu.Lock();valid:=');
  });
  edit('internal/api/server.go',one=>{
    one('writer.Header().Add("Trailer","EF-Lab-Probe")',`offerID:=request.Header.Get("X-EF-Lab-Offer")`);
    one('b,e:=json.Marshal(struct{Server *labrecall.Probe;Journals []*libravdbstore.ResearchFGSpan}{probe,trace.Journals})\n   if e==nil{writer.Header().Set("EF-Lab-Probe",string(b))}',`row:=labrecall.PhaseReceipt{ID:offerID,Server:*probe,JournalSpans:len(trace.Journals)}
   for _,j:=range trace.Journals{
    if j.Writer==0||j.Stripe<j.Encoded||j.Writer<j.Stripe||j.Return<j.Writer{row.Invalid=true;continue}
    row.Writer+=j.Writer-j.Stripe
    row.Stripe+=j.Stripe-j.Encoded
    row.Queue+=j.JournalQueueNS
    row.Commit+=j.JournalCommitNS
   }
   labrecall.RecordPhases(row)`);
  });
  edit('cmd/eventframed/research_recall_probe_test.go',one=>{
    one('if trace{req.Header.Set("X-EF-Lab-Trace","1")}','if trace{req.Header.Set("X-EF-Lab-Trace","1");req.Header.Set("X-EF-Lab-Offer",o.ID)}');
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    const a='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot"}';
    one(a,'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-trace-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-trace-boot"}');
    one('[]int{60421837,90270184}','[]int{30153421,10825048}');
    one('wireRecall(p.client,input,&r,profile,o)','wireRecall(p.client,input,&r,profile&&o.Op=="audit",o)');
    if(process.env.EF_PINNED_FENCE_SMOKE==='1'){
      const start='for i,seed:=range []int{30153421,10825048}';
      one(start,'for i,seed:=range []int{30153421}');
      const order='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-trace-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-trace-boot"}';
      one(order,'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-trace-boot"}');
    }
  });
  edit('internal/store/libravdbstore/research_daemon_delta_oracle.go',one=>{
    one('"encoding/json"','"encoding/json"\n '+imp);
    one('FixedExact int','FixedExact int\n Phases []labrecall.PhaseReceipt `json:",omitempty"`\n PhaseErrors uint64');
    one('proof.FixedRead=s.fixedRead.report()','proof.FixedRead=s.fixedRead.report()\n proof.Phases,proof.PhaseErrors=labrecall.SnapshotPhases()');
  });
}
