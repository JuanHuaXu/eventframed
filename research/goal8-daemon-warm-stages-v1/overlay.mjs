import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_WARM_PHASE_STUDY;
const st='internal/store/libravdbstore/';
const probeImport='"github.com/JuanHuaXu/eventframed/internal/labrecall"';
function edit(path,patch){
  let s=readFileSync(path,'utf8');
  patch((a,b)=>{assert.equal(s.split(a).length,2,`${path}: ${a}`);s=s.replace(a,()=>b);});
  writeFileSync(path,s);
}
if(process.argv[2]!=='apply'){
  const base=process.argv[2],file=join(base,'overlay.mjs');
  writeFileSync(file,readFileSync(file,'utf8')+`
if(process.argv[2]==='apply')await import(${JSON.stringify(pathToFileURL(join(here,'overlay.mjs')).href)});
`);
  edit(join(base,'run.sh'),one=>one('node "$study/score.mjs" "$out" > "$out/summary.json"',''));
}else{
  copyFileSync(process.env.EF_WARM_PHASE_COLLECTOR,'internal/labrecall/phase_receipts.go');
  edit('internal/labrecall/phase_receipts.go',one=>{
    one('Writer,Stripe,Queue,Commit int64','Writer,Stripe,Queue,Commit,Admission,Lookup,Witness int64\n Pauses int');
  });
  edit('internal/labrecall/probe.go',one=>one('Attempts int',`Attempts int
 PinLookup,PinScan,PinDecode,Binding int64
 Certificates,Posteriors,ResidualFetch,Delta int64
 PinCalls,PinBuilds,PublishedBinds int`));
  edit(st+'research_fixed_read.go',one=>{
    one('"github.com/JuanHuaXu/eventframed/internal/model"',`${probeImport}\n "github.com/JuanHuaXu/eventframed/internal/model"`);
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
    one('if publishedScope{\n  if g:=s.researchLoadDecision(v,tenant);g!=nil{',`bindingStart:=probe.Now()
 if probe!=nil{defer func(){probe.Binding+=probe.Now()-bindingStart}()}
 if publishedScope{
  if g:=s.researchLoadDecision(v,tenant);g!=nil{
   if probe!=nil{probe.PublishedBinds++}`);
  });
  edit('internal/service/service.go',one=>{
    const timed=(a,field)=>one(a,`phase${field}:=probe.Now()\n ${a}`);
    const end=(a,field)=>one(a,`if probe!=nil{probe.${field}+=probe.Now()-phase${field}}\n ${a}`);
    timed('selectionCertificate, certificateErr := s.store.GetSelectionCertificate(ctx, request.TenantID)','Certificates');
    end('markCorrelatedBayesianDecisions(&shadow)','Certificates');
    timed('var mixInputs map[string]mixInput','Posteriors');
    end('decisionIndexes := make(map[string]int, len(shadow.Decisions))','Posteriors');
    const residual='cachedResiduals, err := s.loadResidualCandidates(ctx, request, queryDigest, candidates, shadow.Decisions, decisionIndexes)';
    one(residual,`phaseResidualFetch:=probe.Now()\n ${residual}\n if probe!=nil{probe.ResidualFetch+=probe.Now()-phaseResidualFetch}`);
    const delta='deltas, deltaErr := s.materializeRankDeltas(ctx, request, queryDigest, snapshot, candidates)';
    // Keep the preexisting Rank start ahead of this child span.
    one(delta,`phaseDelta:=probe.Now()\n ${delta}\n if probe!=nil{probe.Delta+=probe.Now()-phaseDelta}`);
  });
  edit(st+'research_foreground_trace.go',one=>one('type ResearchFGSpan struct {','type ResearchFGSpan struct {\n ReadDuplicate int64'));
  edit(st+'store.go',one=>{
    const lookup='current, err := s.researchBatchJournalBody(ctx, recordID)';
    one(lookup,`var lookupStart int64
 if z!=nil{lookupStart=t.Now()}
 ${lookup}
 if z!=nil{z.ReadDuplicate=t.Now()-lookupStart}`);
  });
  edit('internal/api/server.go',one=>{
    one('writer.Header().Add("Trailer","EF-Lab-Probe")','offerID:=request.Header.Get("X-EF-Lab-Offer")');
    one('b,e:=json.Marshal(struct{Server *labrecall.Probe;Journals []*libravdbstore.ResearchFGSpan}{probe,trace.Journals})\n   if e==nil{writer.Header().Set("EF-Lab-Probe",string(b))}',`row:=labrecall.PhaseReceipt{ID:offerID,Server:*probe,JournalSpans:len(trace.Journals),Pauses:len(trace.Waits)}
   for _,w:=range trace.Waits{
    if w.Start==0||w.End<w.Start{row.Invalid=true;continue}
    row.Admission+=w.End-w.Start
   }
   for _,j:=range trace.Journals{
    if j.Writer==0||j.Stripe<j.Encoded||j.Writer<j.Stripe||j.Return<j.Writer{row.Invalid=true;continue}
    row.Writer+=j.Writer-j.Stripe
    row.Stripe+=j.Stripe-j.Encoded
    row.Queue+=j.JournalQueueNS
    row.Commit+=j.JournalCommitNS
    row.Lookup+=j.ReadDuplicate
    row.Witness+=j.WitnessNS
   }
   labrecall.RecordPhases(row)`);
  });
  edit('cmd/eventframed/research_recall_probe_test.go',one=>{
    one('if trace{req.Header.Set("X-EF-Lab-Trace","1")}','if trace{req.Header.Set("X-EF-Lab-Trace","1");req.Header.Set("X-EF-Lab-Offer",o.ID)}');
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    const a='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-cut-pub-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-cut-pub-warm-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-cut-pub-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-cut-pub-warm-boot"}';
    const arms=['phase00','phase11'].flatMap(p=>['','-trace'].map(x=>JSON.stringify(`fast-wake-pair-flat-large-asof-${p}-checkpoint-reserve-fixed-cut-pub-warm${x}-boot`)));
    one(a,`order:=[]string{${arms.join(',')}}`);
    one('[]int{92271407,118748728}','[]int{45104701,128100714}');
    one('wireRecall(p.client,input,&r,profile,o)','wireRecall(p.client,input,&r,profile&&o.Op=="audit",o)');
  });
  edit(st+'research_daemon_delta_oracle.go',one=>{
    one('"encoding/json"','"encoding/json"\n '+probeImport);
    one('FixedExact int','FixedExact int\n Phases []labrecall.PhaseReceipt `json:",omitempty"`\n PhaseErrors uint64');
    one('proof.FixedRead=s.fixedRead.report()','proof.FixedRead=s.fixedRead.report()\n proof.Phases,proof.PhaseErrors=labrecall.SnapshotPhases()');
  });
}
