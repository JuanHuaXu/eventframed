import {readFileSync,writeFileSync} from 'node:fs';

const prefix='internal/store/libravdbstore/research_';
function edit(path,changes) {
  let s=readFileSync(prefix+path,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Missing late-decode anchor: '+a);
    s=s.replace(a,()=>b);
  }
  writeFileSync(prefix+path,s);
}
edit('repeated_archives_test.go',[
 ['files map[int]*Store }','files map[int]*Store; sealed map[int]int }'],
 ['files:map[int]*Store{}}','files:map[int]*Store{},sealed:map[int]int{}}'],
 ['v.files[r.file]=f.db','v.files[r.file]=f.db\n   if f.status=="frozen"||f.status=="archived"{v.sealed[r.file]=f.rows}'],
]);
edit('archive_handler_test.go',[
 [' if err:=s.tenant(tenant);err!=nil{return nil,err}\n v,release,err:=s.view(ctx)\n if err!=nil{return nil,err}\n defer release()\n route:=',
  ' return s.archiveSearch(ctx,tenant,vec,cutoff,limit,archiveLateDecode)\n}\nfunc(s handlerArchiveStore) archiveSearch(ctx context.Context,tenant string,vec []float32,cutoff time.Time,limit int,late bool)([]store.SearchResult,error){\n if err:=s.tenant(tenant);err!=nil{return nil,err}\n v,release,err:=s.view(ctx)\n if err!=nil{return nil,err}\n defer release()\n route:='],
 [' var result []store.SearchResult\n seen:=map[string]bool{}',
  ' if late {\n  out,ok,err:=s.tryArchiveLate(ctx,v,tenant,vec,cutoff,limit,route,files)\n  if ok||err!=nil{return out,err}\n  archiveDecodeFallback.Add(1)\n }\n var result []store.SearchResult\n seen:=map[string]bool{}'],
]);
edit('archive_handler_load_test.go',[
 [' Audit model.BackgroundFuzzQueueStatus',' Audit model.BackgroundFuzzQueueStatus\n RawRanked,RawHydrated,RawFallback uint64'],
 [' r:=runHandlerLoad(t,ctx,h,from,count,phase,start)',
  ' r:=runHandlerLoad(t,ctx,h,from,count,phase,start)\n r.RawRanked,r.RawHydrated,r.RawFallback=archiveDecodeRanked.Load(),archiveDecodeHydrated.Load(),archiveDecodeFallback.Load()'],
 [' testArchiveAuditProof(t)',' testArchiveAuditProof(t)\n testArchiveDecodeParity(t)'],
 ['[]string{"idle-exact","bounded-exact","idle-asof","bounded-asof","bounded-asof","idle-asof","bounded-exact","idle-exact"}',
  '[]string{"eager","late","late","eager"}'],
 ['if p=="resumed"{auditMode=mode}',
  'decodeMode:="eager"\n    if p=="resumed"{auditMode="bounded-asof";decodeMode=mode}'],
 ['"EF_ARCHIVE_AUDIT_MODE="+auditMode,','"EF_ARCHIVE_AUDIT_MODE="+auditMode,"EF_ARCHIVE_LATE_DECODE="+decodeMode,'],
]);
writeFileSync(prefix+'archive_decode_test.go',`package libravdbstore

import (
 "context"
 "math"
 "os"
 "reflect"
 "sort"
 "sync/atomic"
 "testing"
 "time"

 "github.com/JuanHuaXu/eventframed/internal/model"
 "github.com/JuanHuaXu/eventframed/internal/store"
 libra "github.com/xDarkicex/libravdb/libravdb"
)

var archiveLateDecode = os.Getenv("EF_ARCHIVE_LATE_DECODE")=="late"
var archiveDecodeRanked,archiveDecodeHydrated,archiveDecodeFallback atomic.Uint64

func(s handlerArchiveStore) tryArchiveLate(ctx context.Context,v *arcView,tenant string,vec []float32,cutoff time.Time,limit int,route map[string]int,files map[int]bool)([]store.SearchResult,bool,error){
 if limit<1{return nil,false,nil}
 inventory:=map[int]map[string]time.Time{}
 for _,r:=range v.rows{
  if !files[r.file]||v.sealed[r.file]==0{continue}
  if !r.Ready||r.available.IsZero(){return nil,false,nil}
  if inventory[r.file]==nil{inventory[r.file]=map[string]time.Time{}}
  inventory[r.file][r.ID]=r.available
 }
 if len(inventory)==0{return nil,false,nil}
 out:=make([]store.SearchResult,0,len(route))
 pending:=map[string]*libra.SearchResult{}
 seen:=map[string]bool{}
 for id:=range files{
  f:=v.files[id]
  if inv:=inventory[id];inv!=nil{
   hits,ok,err:=archiveRawInventory(ctx,f,tenant,vec,v.sealed[id],inv)
   if err!=nil||!ok{return nil,false,err}
   for _,hit:=range hits{
    at:=inv[hit.ID]
    if at.After(cutoff){continue}
    want,ok:=route[hit.ID]
    if !ok||want!=id||seen[hit.ID]{return nil,false,nil}
    seen[hit.ID]=true
    pending[hit.ID]=hit
    out=append(out,store.SearchResult{Event:model.Event{ID:hit.ID,AvailableAt:at},
     Similarity:float64(hit.Score),LabRawDistance:hit.LabRawDistance,LabRawValid:hit.LabRawValid})
   }
   continue
  }
  hits,err:=f.Search(ctx,tenant,vec,cutoff,16)
  if err!=nil{return nil,false,err}
  for _,hit:=range hits{
   want,ok:=route[hit.Event.ID]
   if !ok{continue}
   if want!=id||seen[hit.Event.ID]||hit.Event.AvailableAt.After(cutoff)||hit.Event.TenantID!=tenant{return nil,false,nil}
   seen[hit.Event.ID]=true
   out=append(out,hit)
  }
 }
 if len(seen)!=len(route){return nil,false,nil}
 sort.Slice(out,func(i,j int)bool{
  if out[i].Similarity==out[j].Similarity{return out[i].Event.ID<out[j].Event.ID}
  return out[i].Similarity>out[j].Similarity
 })
 out=out[:min(limit,len(out))]
 hydrated:=uint64(0)
 for i:=range out{
  stub:=out[i].Event
  if hit:=pending[stub.ID];hit!=nil{
   event,err:=decodeStoredEvent(hit.Metadata,true)
   if err!=nil||event.ID!=stub.ID||event.TenantID!=tenant||!event.AvailableAt.Equal(stub.AvailableAt){return nil,false,nil}
   out[i].Event=event
   hydrated++
  }
 }
 archiveDecodeRanked.Add(uint64(len(pending)))
 archiveDecodeHydrated.Add(hydrated)
 return out,true,nil
}

// The pin holds the verified immutable image until results are hydrated.
func archiveRawInventory(ctx context.Context,f *Store,tenant string,vec []float32,n int,inv map[string]time.Time)([]*libra.SearchResult,bool,error){
 if n<1||n>16||n!=len(inv){return nil,false,nil}
 f.eventMu.RLock()
 defer f.eventMu.RUnlock()
 c,err:=f.collection(ctx,tenant)
 if err!=nil{return nil,false,err}
 if c.Stats(ctx).LiveRecordCount!=n{return nil,false,nil}
 result,err:=c.Search(ctx,vec,n)
 if err!=nil{return nil,false,err}
 if len(result.Results)!=n{return nil,false,nil}
 seen:=map[string]bool{}
 for _,hit:=range result.Results{
  if hit==nil||inv[hit.ID].IsZero()||seen[hit.ID]||math.IsNaN(float64(hit.Score))||math.IsInf(float64(hit.Score),0){return nil,false,nil}
  seen[hit.ID]=true
 }
 return result.Results,true,nil
}

func testArchiveDecodeParity(t *testing.T){
 ctx,cancel:=context.WithTimeout(context.Background(),5*time.Second)
 defer cancel()
 h,err:=openArchiveHTTP(ctx,t.TempDir(),true)
 if err!=nil{t.Fatal(err)}
 defer func(){if err:=h.close();err!=nil{t.Error(err)}}()
 vec:=[]float32{1,0,0,0,0,0,0,0}
 for i:=1;i<=18;i++{
  input:=laneProbeInput(i)
  input.Event.EmbeddingModel=archiveHandlerModel()
  if put,err:=h.adapter.Put(ctx,input.Event,vec,input.Event.ID);err!=nil||put.Duplicate{t.Fatalf("fixture Capture %d: %v",i,err)}
 }
 if _,did,err:=h.a.maintain(ctx);err!=nil||!did{t.Fatalf("fixture archive not published: %v",err)}
 v,err:=h.a.pin()
 if err!=nil{t.Fatal(err)}
 defer v.release()
 ctx=context.WithValue(ctx,handlerArchiveViewKey{},v)
 check:=func(cutoff time.Time,k int)[]store.SearchResult{
  want,err:=h.adapter.archiveSearch(ctx,"a",vec,cutoff,k,false)
  if err!=nil{t.Fatal(err)}
  got,err:=h.adapter.archiveSearch(ctx,"a",vec,cutoff,k,true)
  if err!=nil||!reflect.DeepEqual(want,got){t.Fatalf("late decode diverged at k=%d: %v",k,err)}
  return got
 }
 ranked,hydrated:=archiveDecodeRanked.Load(),archiveDecodeHydrated.Load()
 got:=check(laneProbeInput(8).Event.AvailableAt,2)
 if len(got)!=2||got[0].Similarity!=got[1].Similarity||got[0].Event.ID!="offer-001"||got[1].Event.ID!="offer-002"{
  t.Fatal("native tie did not preserve stable ID order")
 }
 if archiveDecodeRanked.Load()-ranked!=8||archiveDecodeHydrated.Load()-hydrated!=2{t.Fatal("historical decode was not deferred")}
 if got:=check(laneProbeInput(8).Event.AvailableAt,24);len(got)!=8||got[7].Event.ID!="offer-008"{t.Fatal("cutoff equality lost")}
 if got:=check(laneProbeCutoff,24);len(got)!=18{t.Fatal("mutable plus archived inventory was incomplete")}
 check(laneProbeCutoff,2)
 fallback:=archiveDecodeFallback.Load()
 v.sealed[arcArchiveBase]++
 check(laneProbeCutoff,4)
 if archiveDecodeFallback.Load()-fallback!=1{t.Fatal("unproved inventory did not fall back")}
}
`);
