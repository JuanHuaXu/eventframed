import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  assert.equal(s.split(a).length,2,path+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}

edit('internal/service/background_fuzz.go',[
 ['}else{events,err=s.getEventsForAnalysis(ctx,job.tenantID,job.eventIDs,job.asOf)}',`}else if backend,ok:=s.store.(interface{
   LabArchiveAuditEvents(context.Context,string,[]string,time.Time)([]model.Event,error)
  });ok&&auditOS.Getenv("EF_ARCHIVE_AUDIT_HYDRATE")=="receipt"{
   events,err=backend.LabArchiveAuditEvents(ctx,job.tenantID,job.eventIDs,job.asOf)
  }else{events,err=s.getEventsForAnalysis(ctx,job.tenantID,job.eventIDs,job.asOf)}`],
]);

const dir='internal/store/libravdbstore/research_archive_';
edit(dir+'handler_load_test.go',[
 ['testArchiveAuditExpiry(t)','testArchiveAuditExpiry(t)\n testArchiveAuditHydration(t)'],
 ['"103","137","181","229"','"241","277","313","349"'],
 ['if policy=="pace"{pace="12"}','if policy=="receipt"{auditHydrate="receipt"}'],
 ['expiry,schedule,pace:="0","0","20"','expiry,schedule,pace:="0","0","20"\n    auditHydrate:="native"'],
 ['"EF_ARCHIVE_AUDIT_PACE="+pace,','"EF_ARCHIVE_AUDIT_PACE="+pace,"EF_ARCHIVE_AUDIT_HYDRATE="+auditHydrate,'],
 ['type handlerLoadWave struct{','type handlerLoadWave struct{\n AuditReceiptHits,AuditReceiptFallback uint64'],
 ['r.PeakPaths=h.a.peakPaths','r.PeakPaths=h.a.peakPaths\n r.AuditReceiptHits,r.AuditReceiptFallback=auditReceiptHits.Load(),auditReceiptFallback.Load()'],
 ['[]string{"fifo-25","pace-25","pace-25","fifo-25","fifo-50","pace-50","pace-50","fifo-50"}',
  '[]string{"fifo-25","receipt-25","receipt-25","fifo-25","fifo-50","receipt-50","receipt-50","fifo-50"}'],
]);

writeFileSync(dir+'audit_hydration_test.go',`package libravdbstore

import (
 "context"
 "encoding/json"
 "errors"
 "reflect"
 "sync/atomic"
 "testing"
 "time"

 "github.com/JuanHuaXu/eventframed/internal/model"
 "github.com/JuanHuaXu/eventframed/internal/store"
)

var auditReceiptHits,auditReceiptFallback atomic.Uint64

func(s handlerArchiveStore) LabArchiveAuditEvents(ctx context.Context,tenant string,ids []string,cutoff time.Time)([]model.Event,error){
 if err:=s.tenant(tenant);err!=nil{return nil,err}
 if err:=ctx.Err();err!=nil{return nil,err}
 v,release,err:=s.view(ctx)
 if err!=nil{return nil,err}
 defer release()
 byID:=make(map[string]arcRow,len(v.rows))
 for _,r:=range v.rows{byID[r.ID]=r}
 out:=make([]model.Event,0,len(ids))
 for _,id:=range ids{
  if err:=ctx.Err();err!=nil{return nil,err}
  r,ok:=byID[id]
  if !ok||!r.Ready{return nil,store.ErrEventNotFound}
  e,proven:=archiveAuditReceipt(r,tenant,cutoff)
  if !proven{
   auditReceiptFallback.Add(1)
   e,err=recycleExact(ctx,v.files[r.file],r.laneProbeRow,cutoff)
   if err!=nil{return nil,err}
  }else{
   auditReceiptHits.Add(1)
  }
  out=append(out,e)
 }
 return out,nil
}

func archiveAuditReceipt(r arcRow,tenant string,cutoff time.Time)(model.Event,bool){
 var p laneProbePayload
 if !r.Ready||r.available.IsZero()||r.available.After(cutoff)||
   len(r.Payload)>16384||r.Digest!=laneProbeDigest(r.Payload)||json.Unmarshal(r.Payload,&p)!=nil||
   p.Event.ID!=r.ID||p.Event.TenantID!=tenant||!p.Event.AvailableAt.Equal(r.available)||
   p.Event.EmbeddingModel!=archiveHandlerModel()||!archiveFinite(p.Vector){return model.Event{},false}
 p.Event.Embedding=p.Vector
 return p.Event,true
}

func testArchiveAuditHydration(t *testing.T){
 t.Helper()
 ctx,cancel:=context.WithTimeout(context.Background(),5*time.Second)
 defer cancel()
 h,err:=openArchiveHTTP(ctx,t.TempDir(),true)
 if err!=nil{t.Fatal(err)}
 defer h.close()
 for i:=1;i<=3;i++{
  input:=laneProbeInput(i)
  input.Event.EmbeddingModel=archiveHandlerModel()
  if _,err:=h.adapter.Put(ctx,input.Event,input.Vector,input.Event.ID);err!=nil{t.Fatal(err)}
 }
 ids:=[]string{laneProbeInput(2).Event.ID,laneProbeInput(1).Event.ID,laneProbeInput(2).Event.ID}
 cutoff:=laneProbeInput(2).Event.AvailableAt
 native,err:=h.adapter.GetEventsWithVectors(ctx,"a",ids,cutoff)
 if err!=nil{t.Fatal(err)}
 fast,err:=h.adapter.LabArchiveAuditEvents(ctx,"a",ids,cutoff)
 if err!=nil||!reflect.DeepEqual(native,fast){t.Fatalf("receipt hydration mismatch: %v",err)}
 fast[0].Embedding[0]=9
 if fast[2].Embedding[0]!=native[2].Embedding[0]{t.Fatal("repeated IDs share returned vector")}
 next,err:=h.adapter.LabArchiveAuditEvents(ctx,"a",ids,cutoff)
 if err!=nil||!reflect.DeepEqual(native,next){t.Fatal("caller mutated receipt inputs")}
 if _,err:=h.adapter.LabArchiveAuditEvents(ctx,"a",ids,cutoff.Add(-time.Nanosecond));!errors.Is(err,store.ErrEventNotFound){t.Fatalf("future ID admitted: %v",err)}
 if _,err:=h.adapter.LabArchiveAuditEvents(ctx,"a",[]string{"missing"},cutoff);!errors.Is(err,store.ErrEventNotFound){t.Fatalf("missing ID admitted: %v",err)}
 if _,err:=h.adapter.LabArchiveAuditEvents(ctx,"b",ids,cutoff);err==nil{t.Fatal("foreign tenant admitted")}
 view,err:=h.a.pin()
 if err!=nil{t.Fatal(err)}
 defer view.release()
 row:=view.rows[0]
 if _,ok:=archiveAuditReceipt(row,"a",cutoff);!ok{t.Fatal("valid witness took the fallback")}
 for _,bad:=range []arcRow{
  {laneProbeRow:laneProbeRow{Ready:true,Payload:row.Payload,Digest:"mismatch"},available:row.available},
  {laneProbeRow:laneProbeRow{ID:row.ID,Ready:false,Payload:row.Payload,Digest:row.Digest},available:row.available},
 }{if _,ok:=archiveAuditReceipt(bad,"a",cutoff);ok{t.Fatal("invalid or pending witness admitted")}}
}
`);
