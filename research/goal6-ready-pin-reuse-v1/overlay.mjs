import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file=process.argv[2];
let s=readFileSync(file,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
const field=s.match(/^\s*PinLock\s+libravdbstore\.ResearchNativeSpan.+$/m)?.[0];
assert.ok(field);
one(field,field+`
 Group int \`json:"group,omitempty"\`
 Size int \`json:"size,omitempty"\`
 Released int64 \`json:"released,omitempty"\``);
const from=s.indexOf('func TestHandlerAuditTrace(t *testing.T) {');
const to=s.indexOf('func wave(',from);
assert.ok(from>0&&to>from);
s=s.slice(0,from)+`func TestHandlerAuditTrace(t *testing.T) {
 for _,arrival:=range []string{"steady","burst"}{
  for _,jobs:=range []string{"spread","cluster"}{
   for _,seed:=range []int{52813,78233}{
    order:=[]string{"separate","ready"}
    if seed==78233 {slices.Reverse(order)}
    for _,mode:=range order{
     t.Run(fmt.Sprintf("%s/%s/%d/%s",arrival,jobs,seed,mode),func(t *testing.T){wave(t,arrival,jobs,seed,mode)})
    }
   }
  }
 }
}

`+s.slice(to);
one('func wave(t *testing.T, arrival string, seed int, mode string) {','func wave(t *testing.T, arrival,jobs string, seed int, mode string) {');
const a=s.indexOf('\tdispatch(audits,');
const b=s.indexOf('\tproducers.Wait()',a);
assert.ok(a>0&&b>a);
s=s.slice(0,a)+`
 pending:=make(chan int,4)
 workers.Add(1)
 go func(){
  defer workers.Done()
  cap:=1
  if mode=="ready"{cap=4}
  readyBatches(pending,cap,func(i int)uint64{return audits[i].LSN},func(group []int){
   leader:=&audits[group[0]]
   leader.Start=clock()
   pin,span,e:=f.view.TimedPin(ctx,leader.LSN,clock)
   if e==nil&&(pin==nil||pin.LSN!=leader.LSN){e=fmt.Errorf("resolved unexpected retention position")}
   leader.PinLock=span
   pinReady:=clock()
   for _,i:=range group{
    r:=&audits[i]
    r.Group=group[0]+1
    r.Size=len(group)
    r.Pinned=pinReady
    if i!=group[0]{r.Start=clock()}
    if e==nil{
     for j:=range tenants{
      rows,phase,err:=f.view.Scan(ctx,j,r.LSN,clock)
      if err!=nil {e=err;break}
      r.rows[j]=rows
      r.Spans=append(r.Spans,phase)
     }
    }
   }
   if pin!=nil{pin.Close()}
   done:=clock()
   for _,i:=range group{
    r:=&audits[i]
    r.Released=done
    r.Done=done
    r.Status=200
    if e!=nil {r.Status=503;r.rows=[2][]string{};r.Spans=nil}
   }
  })
 }()
 go func(){
  defer producers.Done()
  defer close(pending)
  for i:=range audits{
   offer:=time.Duration(i)*time.Second/12+3*time.Millisecond
   if jobs=="cluster"{offer=time.Duration(i/3)*250*time.Millisecond+3*time.Millisecond}
   time.Sleep(time.Until(origin.Add(offer)))
   r:=&audits[i]
   custody.Lock()
   r.Offer=offer.Nanoseconds()
   r.Enqueue=clock()
   r.LSN=published.Load()
   custody.Unlock()
   select{
   case pending<-i:
   default:r.Status=429;r.Done=clock()
   }
  }
 }()
`+s.slice(b);
one('if mode != "history" || a.Status != 200 {','if a.Status != 200 {');
one('workers.Wait()','workers.Wait()\n if n,err:=f.view.Leases(ctx);err!=nil||n!=0{t.Fatalf("lease leak: %d %v",n,err)}');
one('"mode": mode, "start_lsn"','"mode": mode, "jobs":jobs, "start_lsn"');
one('HANDLER_AUDIT %s','READY_PINS %s');
writeFileSync(file,s);
