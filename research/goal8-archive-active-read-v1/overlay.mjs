import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_';
function edit(file,changes){
 const path=dir+file+'_test.go';
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  if(s.split(a).length!==2)throw Error('Missing active read anchor: '+file+' '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
writeFileSync('research-native-db/libravdb/lab_receipt_score.go',`package libravdb
import "github.com/xDarkicex/libravdb/internal/util"

func LabReceiptCosine(query []float32) func([]float32)float32 {
 q:=vectorForIndex(CosineDistance,query)
 return func(vector []float32)float32{
  return publicScore(CosineDistance,util.CosineDistance_func(q,vectorForIndex(CosineDistance,vector)))
 }
}
`);
edit('repeated_archives',[
 ['pinnedAt time.Time }','pinnedAt time.Time; active int }'],
 [' v.pinnedAt=time.Now()',' v.active=a.active\n v.pinnedAt=time.Now()'],
]);
edit('archive_decode',[
 [' if len(inventory)==0{return nil,false,nil}',
  ' activeFast:=archiveActiveReadEnabled(ctx)&&files[v.active]\n if len(inventory)==0&&!activeFast{return nil,false,nil}'],
 ['  mutable:=scopedprobe.Start(ctx,"mutableShard")\n  hits,err:=f.Search(ctx,tenant,vec,cutoff,16)\n  mutable()',`  var hits []store.SearchResult
  var err error
  proven:=false
  if activeFast&&id==v.active{
   active:=scopedprobe.Start(ctx,"activeReceiptUS")
   hits,proven=archiveActiveReceipts(v,f,tenant,vec,cutoff)
   active()
   if proven{scopedprobe.Count(ctx,"activeReceiptRead")}else{scopedprobe.Count(ctx,"activeReceiptFallback")}
  }
  if !proven{
   mutable:=scopedprobe.Start(ctx,"mutableShard")
   hits,err=f.Search(ctx,tenant,vec,cutoff,16)
   mutable()
  }`],
]);
edit('archive_pending_native',[
 [' var packet model.ContextPacket\n arcHTTPCall(t,ctx,h,"POST","/v1/context:recall",q,&packet,200)',
  ` fastCtx:=context.WithValue(ctx,archiveActiveReadKey{},true)
 assertArchivePendingActive(t,fastCtx,h,q.AsOf)
 var packet model.ContextPacket
 arcHTTPCall(t,ctx,h,"POST","/v1/context:recall",q,&packet,200)`],
]);
edit('archive_handler_load',[
 [' testArchivePendingWait(t)',' testArchivePendingWait(t)\n testArchiveActiveReceiptParity(t)\n if os.Getenv("EF_ARCHIVE_ACTIVE_GUARD_ONLY")=="1"{return}'],
 ['[]string{"immediate-25","wait-25","wait-25","immediate-25","immediate-50","wait-50","wait-50","immediate-50"}',
  '[]string{"native-25","receipt-25","receipt-25","native-25","native-50","receipt-50","receipt-50","native-50"}'],
 ['startupMode,nativeMode,pendingPolicy:="serial","locked","immediate"',
  'startupMode,nativeMode,pendingPolicy,readMode:="serial","locked","immediate","native"'],
 ['pendingPolicy,mix,_=strings.Cut(mode,"-")','readMode,mix,_=strings.Cut(mode,"-")'],
 ['"EF_ARCHIVE_PENDING_POLICY="+pendingPolicy,','"EF_ARCHIVE_PENDING_POLICY="+pendingPolicy,"EF_ARCHIVE_ACTIVE_READ="+readMode,'],
]);
writeFileSync(dir+'archive_active_read_test.go',`package libravdbstore

import (
 "context"
 "encoding/json"
 "math"
 "os"
 "reflect"
 "testing"
 "time"
 "github.com/JuanHuaXu/eventframed/internal/store"
 "github.com/JuanHuaXu/eventframed/internal/scopedprobe"
 libra "github.com/xDarkicex/libravdb/libravdb"
)
type archiveActiveReadKey struct{}

func archiveActiveReadEnabled(ctx context.Context)bool{
 v,_:=ctx.Value(archiveActiveReadKey{}).(bool)
 return v||os.Getenv("EF_ARCHIVE_ACTIVE_READ")=="receipt"
}
func archiveFinite(v []float32)bool{
 if len(v)!=8{return false}
 for _,x:=range v{if math.IsNaN(float64(x))||math.IsInf(float64(x),0){return false}}
 return true
}
func archiveActiveReceipts(v *arcView,f *Store,tenant string,query []float32,cutoff time.Time)([]store.SearchResult,bool){
 if f==nil||f.config.Dimension!=8||f.config.Quantization!="none"||
  f.config.EmbeddingModel!=archiveHandlerModel()||libra.LabCanonicalRawRankEnabled()||!archiveFinite(query){return nil,false}
 score:=libra.LabReceiptCosine(query)
 out:=make([]store.SearchResult,0,8)
 n:=0
 for _,r:=range v.rows{
  if r.file!=v.active{continue}
  n++
  if n>8||!r.Ready||r.available.IsZero(){return nil,false}
  if r.available.After(cutoff){continue}
  // Each ready receipt was published from a successful native write or an exact reopen check.
  var p laneProbePayload
  if json.Unmarshal(r.Payload,&p)!=nil||p.Event.ID!=r.ID||p.Event.TenantID!=tenant||
   !p.Event.AvailableAt.Equal(r.available)||!archiveFinite(p.Vector){return nil,false}
  sim:=score(p.Vector)
  if math.IsNaN(float64(sim))||math.IsInf(float64(sim),0){return nil,false}
  p.Event.Embedding=nil
  out=append(out,store.SearchResult{Event:p.Event,Similarity:float64(sim)})
 }
 return out,true
}

func testArchiveActiveReceiptParity(t *testing.T){
 ctx,cancel:=context.WithTimeout(context.Background(),5*time.Second)
 defer cancel()
 h,err:=openArchiveHTTP(ctx,t.TempDir(),true)
 if err!=nil{t.Fatal(err)}
 defer h.close()
 for i:=1;i<=8;i++{
  input:=laneProbeInput(i)
  input.Event.EmbeddingModel=archiveHandlerModel()
  if _,err:=h.adapter.Put(ctx,input.Event,input.Vector,input.Event.ID);err!=nil{t.Fatal(err)}
 }
 for _,q:=range [][]float32{{1,0,0,0,0,0,0,0},{-1,2,0,3,4,0,0,0},{0,0,0,0,0,0,0,0}}{
  for _,cutoff:=range []time.Time{laneProbeInput(4).Event.AvailableAt,laneProbeCutoff}{
   for _,k:=range []int{1,8}{
    native,err:=h.adapter.archiveSearch(ctx,"a",q,cutoff,k,true)
    if err!=nil{t.Fatal(err)}
    fast,tr:=scopedprobe.Attach(context.WithValue(ctx,archiveActiveReadKey{},true))
    result,err:=h.adapter.archiveSearch(fast,"a",q,cutoff,k,true)
    if err!=nil||tr["activeReceiptRead"]!=1||!reflect.DeepEqual(native,result){
     t.Fatalf("active receipt parity failed at %d: %v: %v",k,err,tr)
    }
   }
  }
 }
 view,err:=h.a.pin()
 if err!=nil{t.Fatal(err)}
 defer view.release()
 view.rows[0].Ready=false
 pin:=context.WithValue(ctx,handlerArchiveViewKey{},view)
 fast,tr:=scopedprobe.Attach(context.WithValue(pin,archiveActiveReadKey{},true))
 q:=[]float32{1,0,0,0,0,0,0,0}
 rows,err:=h.adapter.archiveSearch(fast,"a",q,laneProbeCutoff,8,true)
 if err!=nil||tr["activeReceiptFallback"]!=1||len(rows)!=8{t.Fatalf("unproved ready inventory did not fall back: %v %v",err,tr)}
}

func assertArchivePendingActive(t *testing.T,ctx context.Context,h *archiveHTTP,cutoff time.Time){
 t.Helper()
 fast,tr:=scopedprobe.Attach(ctx)
 q:=[]float32{1,0,0,0,0,0,0,0}
 rows,err:=h.adapter.archiveSearch(fast,"a",q,cutoff,8,true)
 if err!=nil||tr["activeReceiptRead"]!=1||len(rows)!=2{t.Fatalf("parked write not isolated by receipt path: %v %v",err,tr)}
 for _,r:=range rows{if r.Event.ID==arcHandlerTurn(3).Turn.ID{t.Fatal("pending native row became visible")}}
}
`);
