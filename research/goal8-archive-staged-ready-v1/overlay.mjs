import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,changes){
  const path=dir+file;
  let s=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique staged anchor in '+file+': '+a);
    s=s.replace(a,b);
  }
  writeFileSync(path,s);
}
edit('research_repeated_archives_test.go',[
  ['type arcRow struct{ laneProbeRow; file int }','type arcRow struct{ laneProbeRow; file int; available time.Time }'],
  ['mode!="cutoffBatch"','mode!="cutoffBatch"&&mode!="cutoffStaged"'],
  [' cutAfterCommit func()',' cutAfterCommit func()\n deferred []int\n allowDeferred bool\n deferredUS int64'],
  ['arcRow{r,r.Lane}','arcRow{laneProbeRow:r,file:r.Lane}'],
  [' a.rows=rows\n for id,f:=range a.files{if f.status=="retiring"{if err=a.recycle(ctx,id,nil);err!=nil{return err}}}',` for i:=range rows{
  var x laneProbePayload
  if err=json.Unmarshal(rows[i].Payload,&x);err!=nil{return err}
  rows[i].available=x.Event.AvailableAt
 }
 a.rows=rows
 retiring:=[]int{}
 for id,f:=range a.files{if f.status=="retiring"{retiring=append(retiring,id)}}
 sort.Ints(retiring)
 for i,id:=range retiring{
  if a.mode=="cutoffStaged"&&i>0{a.deferred=append(a.deferred,id);continue}
  if err=a.recycle(ctx,id,nil);err!=nil{return err}
 }`],
  ['Payload:raw,Digest:digest,Ready:true},a.active}', 'Payload:raw,Digest:digest,Ready:true},a.active,input.Event.AvailableAt}'],
  ['a.mode=="both"||a.mode=="cutoff"','a.mode=="both"||a.mode=="cutoff"||a.mode=="cutoffStaged"'],
  ['func(a *arcLab) maintain(ctx context.Context)(cycle arcCycle,did bool,retErr error){\n a.mu.Lock()',`func(a *arcLab) maintain(ctx context.Context)(cycle arcCycle,did bool,retErr error){
 a.mu.Lock()
 if len(a.deferred)>0&&a.allowDeferred{
  id:=a.deferred[0]
  a.mu.Unlock()
  start:=time.Now()
  if err:=a.recycle(ctx,id,nil);err!=nil{return cycle,false,err}
  a.mu.Lock()
  a.deferred=a.deferred[1:]
  a.deferredUS+=time.Since(start).Microseconds()
  a.mu.Unlock()
  return cycle,false,nil
 }`],
]);

const file=dir+'research_repeated_archives_test.go';
const src=readFileSync(file,'utf8');
const search=src.indexOf('func(v *arcView) search(');
if(search<0)throw Error('Missing preceding search');
writeFileSync(file,src.slice(0,search)+`
type arcSearchProof struct{
 rows []arcRow
 seen map[string]bool
 cutoff time.Time
}

// Serving enforces the pinned visibility contract from checked metadata.
// The independent JSON oracle verifies the packet later, outside the wave.
func(v *arcView) search(ctx context.Context,cutoff time.Time)(int,*arcSearchProof,error){
 visible:=map[string]int{}
 eligibleFiles:=map[int]bool{}
 for _,r:=range v.rows{
  if !r.available.After(cutoff){visible[r.ID]=r.file;eligibleFiles[r.file]=true}
 }
 ids:=make([]int,0,len(v.files))
 for id:=range v.files{ids=append(ids,id)}
 sort.Ints(ids)
 seen:=map[string]bool{}
 skipped:=0
 for _,id:=range ids{
  if !eligibleFiles[id]{skipped++;continue}
  rows,err:=v.files[id].Search(ctx,"a",[]float32{1,0,0,0,0,0,0,0},cutoff,16)
  if err!=nil{return 0,nil,err}
  for _,hit:=range rows{
   if hit.Event.AvailableAt.After(cutoff){return 0,nil,errors.New("native search leaked future event")}
   if allowed,ok:=visible[hit.Event.ID];ok{
    if allowed!=id||seen[hit.Event.ID]{return 0,nil,errors.New("duplicate or wrong generation")}
    seen[hit.Event.ID]=true
   }
  }
 }
 return skipped,&arcSearchProof{v.rows,seen,cutoff},nil
}
func(p *arcSearchProof) verify()error{
 n:=0
 for _,r:=range p.rows{
  var x laneProbePayload
  if err:=json.Unmarshal(r.Payload,&x);err!=nil{return err}
  if !x.Event.AvailableAt.After(p.cutoff){
   n++
   if !p.seen[r.ID]{return fmt.Errorf("missing eligible hit %s",r.ID)}
  }else if p.seen[r.ID]{return fmt.Errorf("future hit %s",r.ID)}
 }
 if len(p.seen)!=n{return errors.New("unexpected search result")}
 return nil
}
`);
edit('research_archive_wave_test.go',[
  ['AckFromStartUS int64 }','AckFromStartUS int64; Proof *arcSearchProof }'],
  [' FirstAckFromStartUS int64',' FirstAckFromStartUS,OracleUS int64\n Proofs int'],
  ['     captures<-r\n','     captures<-r\n     if !r.Busy&&r.Err==nil{a.mu.Lock();a.allowDeferred=true;a.mu.Unlock()}\n'],
  ['      skipped:=0','      skipped:=0\n      var proof *arcSearchProof'],
  ['skipped,e=v.search(ctx,cutoff)','skipped,proof,e=v.search(ctx,cutoff)'],
  ['Err:e,Skipped:skipped}','Err:e,Skipped:skipped,Proof:proof}'],
  ['   take:=func(ch','   proofs:=make([]*arcSearchProof,0,400)\n   take:=func(ch'],
  ['     r.SkippedPaths+=x.Skipped','     r.SkippedPaths+=x.Skipped\n     if x.Proof!=nil{proofs=append(proofs,x.Proof)}'],
  ['  return r',`  if len(proofs)!=len(r.RecallUS){t.Fatal("incomplete offline oracle evidence")}
  oracle:=time.Now()
  for _,proof:=range proofs{if err:=proof.verify();err!=nil{t.Fatal(err)}}
  r.OracleUS=time.Since(oracle).Microseconds()
  r.Proofs=len(proofs)
  return r`],
]);
edit('research_archive_restart_test.go',[
  ['[]string{"cutoff","cutoffBatch","cutoffBatch","cutoff"}','[]string{"cutoff","cutoffStaged","cutoffStaged","cutoff"}'],
  [' ExitToReadyUS,ExitToFirstAckUS,FinalReopenUS int64',' ExitToReadyUS,ExitToFirstAckUS,FinalReopenUS,DeferredUS int64\n EmptyAtReady int'],
  ['   if empty!=2||a.files[a.active].rows!=8{t.Fatal("did not reconcile both retired sources")}',`   r.EmptyAtReady=empty
   wantEmpty:=2
   if mode=="cutoffStaged"{wantEmpty=1}
   if empty!=wantEmpty||len(a.deferred)!=2-wantEmpty||a.files[a.active].rows!=8{
    t.Fatal("unexpected recovered empty or deferred state",empty,a.deferred)
   }`],
  ['   r.FinalRows=len(a.rows)','   r.DeferredUS=a.deferredUS\n   if len(a.deferred)!=0||(r.DeferredUS>0)!=(mode=="cutoffStaged"){t.Fatal("deferred cleanup was not witnessed")}\n   r.FinalRows=len(a.rows)'],
]);
