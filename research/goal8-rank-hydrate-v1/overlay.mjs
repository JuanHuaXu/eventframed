import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Nonunique: '+a);return s.replace(a,b);}
function edit(file,...changes){
  const path=dir+file;
  let s=readFileSync(path,'utf8');
  for(const [a,b] of changes)s=replace(s,a,b);
  writeFileSync(path,s);
}
edit('scoped_append_overlap_lab.go',
  [' type imageProof struct{ rows,known int; earliest time.Time }',` type imageProof struct{ rows,known int; earliest time.Time }
 var imageAvailable map[string]time.Time
 if labRankBeforeHydration{imageAvailable=map[string]time.Time{}}`],
  ['                    b.known++','                    b.known++\n                    if imageAvailable!=nil{imageAvailable[id]=at}'],
  ['    var cutoffs map[*Store]time.Time','    var cutoffs map[*Store]time.Time\n    var imageCounts map[*Store]int\n    if imageAvailable!=nil{imageCounts=map[*Store]int{}}'],
  ['if b.rows==b.known&&o.viewMemo.completeFlatImage(ctx,seg,b.rows){cutoffs[seg]=b.earliest}',`if b.rows==b.known&&o.viewMemo.completeFlatImage(ctx,seg,b.rows){
                cutoffs[seg]=b.earliest
                if imageCounts!=nil{imageCounts[seg]=b.rows}
            }`],
  ['coverage,cutoffs}, nil','coverage,cutoffs,imageCounts,imageAvailable}, nil'],
  [' imageEarliest map[*Store]time.Time\n}',' imageEarliest map[*Store]time.Time\n imageCounts map[*Store]int\n imageAvailable map[string]time.Time\n}'],
);
edit('scoped_append_native_rank_lab.go',
  ['"errors"','"errors"\n "fmt"\n "os"\n "github.com/JuanHuaXu/eventframed/internal/model"'],
  ['var errLabRawUnavailable',`var labRankBeforeHydration=os.Getenv("EF_LAB_RANK_HYDRATE")=="1"
var errLabRawWitness=errors.New("immutable raw hit lacks an exact view witness")

var errLabRawUnavailable`],
  ['func (w labNativeRankView) Search(ctx context.Context, tenant string, v []float32, cutoff time.Time, k int) ([]store.SearchResult, error) {',`func (w labNativeRankView) Search(ctx context.Context, tenant string, v []float32, cutoff time.Time, k int) ([]store.SearchResult,error){
 rows,err:=w.searchNativeRank(ctx,tenant,v,cutoff,k,labRankBeforeHydration)
 if errors.Is(err,errLabRawWitness){
    if e:=ctx.Err();e!=nil{return nil,e}
    scopedprobe.Count(ctx,"raw_full_fallback")
    return w.searchNativeRank(ctx,tenant,v,cutoff,k,false)
 }
 return rows,err
}

func (w labNativeRankView) searchNativeRank(ctx context.Context, tenant string, v []float32, cutoff time.Time, k int, late bool) ([]store.SearchResult, error) {`],
  ['\tvar out []store.SearchResult\n\tfor _, s := range sources {',` var pending map[string]*libra.SearchResult
 if late{pending=map[string]*libra.SearchResult{}}
\tvar out []store.SearchResult
\tfor _, s := range sources {`],
  ['\t\trows, err := s.Search(ctx, tenant, v, cutoff, k)\n        frozen()',`        var rows []store.SearchResult
        var err error
        if late&&w.imageCounts[s]>0&&s!=w.Store&&s!=w.appendLane {
            var hits map[string]*libra.SearchResult
            rows,hits,err=w.rawVerifiedImage(ctx,s,tenant,v,cutoff,k)
            if errors.Is(err,errLabRawWitness){
                scopedprobe.Count(ctx,"raw_image_fallback")
                rows,err=s.Search(ctx,tenant,v,cutoff,k)
            }else{
                for id,hit:=range hits{pending[id]=hit}
            }
        }else{rows,err=s.Search(ctx,tenant,v,cutoff,k)}
        frozen()`],
  ['\treturn labNativeRawTopK(out, k)\n}',`    if len(pending)>0{
        // The base or another eager source must never alias a raw hit.
        seenPending:=make(map[string]bool,len(pending))
        for _,row:=range out{
            id:=row.Event.ID
            if pending[id]==nil{continue}
            if seenPending[id]{return nil,errLabRawWitness}
            seenPending[id]=true
        }
    }
    rows,err:=labNativeRawTopK(out,k)
    if err!=nil||len(pending)==0{return rows,err}
    decode:=scopedprobe.Start(ctx,"search_decode")
    defer decode()
    for i:=range rows{
        stub:=rows[i].Event
        if hit:=pending[stub.ID];hit!=nil{
            event,e:=decodeStoredEvent(hit.Metadata,true)
            if e!=nil||event.ID!=stub.ID||event.TenantID!=tenant||!event.AvailableAt.Equal(stub.AvailableAt){
                return nil,errLabRawWitness
            }
            rows[i].Event=event
            scopedprobe.Count(ctx,"raw_global_hydrated")
        }
    }
    return rows,nil
}

// Match eager expansion and per-image truncation using the verified time
// and identity of each immutable row. Keep exactly the native raw scores.
func(w labNativeRankView) rawVerifiedImage(ctx context.Context,s *Store,tenant string,v []float32,cutoff time.Time,k int)([]store.SearchResult,map[string]*libra.SearchResult,error){
    waited:=scopedprobe.Start(ctx,"search_event_wait")
    scopedprobe.SignalSearch(ctx)
    gate:=s.labEventReadGate(tenant)
    gate.RLock()
    waited()
    defer gate.RUnlock()
    c,err:=s.collection(ctx,tenant)
    if err!=nil{return nil,nil,err}
    live:=w.imageCounts[s]
    for probe:=min(k,live);;probe=min(live,probe*2){
        backend:=scopedprobe.Start(ctx,"search_backend")
        results,err:=c.Search(ctx,v,probe)
        backend()
        if err!=nil{return nil,nil,fmt.Errorf("search events: %w",err)}
        if len(results.Results)!=probe{return nil,nil,errLabRawWitness}
        out:=make([]store.SearchResult,0,min(k,probe))
        hits:=make(map[string]*libra.SearchResult,probe)
        for _,hit:=range results.Results{
            if hit==nil||hit.ID==""||w.segments[hit.ID]!=s||!hit.LabRawValid||
                math.IsNaN(float64(hit.LabRawDistance))||math.IsInf(float64(hit.LabRawDistance),0){
                return nil,nil,errLabRawWitness
            }
            at:=w.imageAvailable[hit.ID]
            if at.IsZero(){return nil,nil,errLabRawWitness}
            if at.After(cutoff){continue}
            if hits[hit.ID]!=nil{return nil,nil,errLabRawWitness}
            hits[hit.ID]=hit
            out=append(out,store.SearchResult{Event:model.Event{ID:hit.ID,AvailableAt:at},
                Similarity:float64(hit.Score),LabRawDistance:hit.LabRawDistance,LabRawValid:true})
            if len(out)==k{break}
        }
        if len(out)==k||probe==live{
            for range out{scopedprobe.Count(ctx,"raw_ranked")}
            return out,hits,nil
        }
    }
}`],
);
edit('research_full_backlog_restart_test.go',
  ['[]string{"control","prune","prune","control"}','[]string{"control","late","late","control"}'],
  ['        c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=1","EF_LAB_IMAGE_CUTOFF=0")\n        if arm=="prune"{c.Env=append(c.Env,"EF_LAB_IMAGE_CUTOFF=1")}',`        c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=1","EF_LAB_IMAGE_CUTOFF=1","EF_LAB_RANK_HYDRATE=0")
        if arm=="late"{c.Env=append(c.Env,"EF_LAB_RANK_HYDRATE=1")}`],
);

const prior=new URL('../goal8-image-cutoff-v1/guard_test.go.txt',import.meta.url);
let guard=readFileSync(prior,'utf8');
for(const [a,b] of [
  ['TestResearchImageCutoffParity','TestResearchRankHydrateParity'],
  [' prior,memo:=labPruneFutureImages,labMemoEnabled',' prior,memo,late:=labPruneFutureImages,labMemoEnabled,labRankBeforeHydration'],
  [' labPruneFutureImages,labMemoEnabled=true,true',' labPruneFutureImages,labMemoEnabled,labRankBeforeHydration=true,true,true'],
  ['t.Cleanup(func(){labPruneFutureImages,labMemoEnabled=prior,memo})','t.Cleanup(func(){labPruneFutureImages,labMemoEnabled,labRankBeforeHydration=prior,memo,late})'],
  ['(labNativeRankView{control,nil}).Search(ctx,"a",vector,cut,k)','(labNativeRankView{control,nil}).searchNativeRank(ctx,"a",vector,cut,k,false)'],
  [' check(replacement,at,4,0,2)',` check(replacement,at,4,0,2)
 check(replacement,at,1,0,1)
 trace,p:=scopedprobe.Attach(ctx)
 got,err:=(labNativeRankView{replacement,nil}).Search(trace,"a",vector,later,1)
 if err!=nil||len(got)!=1||got[0].Event.ID!="future-a"||p["raw_global_hydrated"]!=1{
  t.Fatal("top-1 tie or hydration count",got,p,err)
 }
 optional:=replacement.imageAvailable["future-a"]
 delete(replacement.imageAvailable,"future-a")
 trace,p=scopedprobe.Attach(ctx)
 got,err=(labNativeRankView{replacement,nil}).Search(trace,"a",vector,later,1)
 if err!=nil||len(got)!=1||got[0].Event.ID!="future-a"||p["raw_image_fallback"]!=1{
  t.Fatal("missing row witness did not use eager search",got,p,err)
 }
 replacement.imageAvailable["future-a"]=optional`],
  ['IMAGE_CUTOFF_PARITY strict=true ties=true replacement=true incomplete_search=true','RANK_HYDRATE_PARITY strict=true ties=true replacement=true incomplete_search=true witness_fallback=true'],
])guard=replace(guard,a,b);
writeFileSync(dir+'research_rank_hydrate_guard_test.go',guard);
