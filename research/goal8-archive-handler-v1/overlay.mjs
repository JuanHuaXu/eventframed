import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
const l=dir+'research_lane_exact_test.go';
let s=readFileSync(l,'utf8');
for(const [a,b] of [
  [' Vector []float32',' Vector []float32\n RequestDigest string `json:"request_digest,omitempty"`'],
  ['laneProbePayload{e,vector}','laneProbePayload{Event:e,Vector:vector}'],
]){
  if(s.split(a).length!==2)throw Error('Missing receipt input anchor: '+a);
  s=s.replace(a,b);
}
writeFileSync(l,s);

const p=dir+'research_repeated_archives_test.go';
s=readFileSync(p,'utf8');
const begin=s.indexOf('func(a *arcLab) capture(');
const end=s.indexOf('func(a *arcLab) withSpare()',begin);
if(begin<0||end<0||s.split('EmbeddingModel:"lane-probe"').length!==2)throw Error('Missing archive write anchors');
const replacement=`
func(a *arcLab) capture(ctx context.Context,n int)error{
 input:=laneProbeInput(n)
 input.Event.EmbeddingModel=archiveHandlerModel()
 _,_,err:=a.handlerPut(ctx,input)
 return err
}

func(a *arcLab) handlerPut(ctx context.Context,input laneProbePayload)(rev int,dup bool,retErr error){
 a.mu.Lock()
 defer a.mu.Unlock()
 if a.failed{return 0,false,laneProbeUnavailable}
 if input.Event.TenantID!="a"||input.Event.Composition!=nil{return 0,false,errors.New("bounded archive fixture only accepts tenant a ordinary events")}
 raw,err:=json.Marshal(input)
 if err!=nil||len(raw)>16384{return 0,false,errors.New("invalid bounded receipt payload")}
 digest:=laneProbeDigest(raw)
 for _,r:=range a.rows{
  if r.ID!=input.Event.ID{continue}
  if r.Digest==digest{return len(a.rows),true,nil}
  var old laneProbePayload
  if err=json.Unmarshal(r.Payload,&old);err!=nil{return 0,false,err}
  if input.RequestDigest!=""&&old.RequestDigest==input.RequestDigest{return len(a.rows),true,nil}
  return 0,false,store.ErrIdempotencyConflict
 }
 f:=a.files[a.active]
 if f.rows==8{
  next:=-1
  for i:=0;i<arcLive;i++{if a.files[i].status=="empty"{next=i;break}}
  if next<0{return 0,false,laneProbeFull}
  if err=a.tx(ctx,func(tx *sql.Tx)error{
   if e:=mustAffect(tx.ExecContext(ctx,"UPDATE files SET status='frozen' WHERE id=? AND status='active'",a.active));e!=nil{return e}
   return mustAffect(tx.ExecContext(ctx,"UPDATE files SET status='active' WHERE id=? AND status='empty'",next))
  });err!=nil{a.failed=true;return 0,false,err}
  f.status,a.active="frozen",next
  f=a.files[next]
  f.status="active"
 }
 rev=len(a.rows)+1
 defer func(){if retErr!=nil{a.failed=true}}()
 if _,err=a.db.ExecContext(ctx,"INSERT INTO receipts VALUES(?,?,?,?,?,0)",input.Event.ID,rev,a.active,raw,digest);err!=nil{return 0,false,err}
 if put,err:=f.db.Put(ctx,input.Event,input.Vector,digest);err!=nil||put.Duplicate{return 0,false,fmt.Errorf("unproved capture: %v",err)}
 if err=mustAffect(a.db.ExecContext(ctx,"UPDATE receipts SET ready=1 WHERE revision=? AND ready=0",rev));err!=nil{return 0,false,err}
 a.rows=append(a.rows,arcRow{laneProbeRow{ID:input.Event.ID,Revision:rev,Lane:a.active,Payload:raw,Digest:digest,Ready:true},a.active,input.Event.AvailableAt})
 f.rows++
 return rev,false,nil
}
`;
writeFileSync(p,(s.slice(0,begin)+replacement+s.slice(end))
  .replace('EmbeddingModel:"lane-probe"','EmbeddingModel:archiveHandlerModel()'));
