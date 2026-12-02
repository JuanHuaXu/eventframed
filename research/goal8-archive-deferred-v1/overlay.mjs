import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(name,changes){
  const path=dir+name;
  let src=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    if(src.split(a).length!==2)throw Error('Nonunique deferred cleanup anchor: '+a);
    src=src.replace(a,b);
  }
  writeFileSync(path,src);
}
edit('research_repeated_archives_test.go',[
  [' deferredUS int64',' deferredUS int64\n deferredAt time.Time\n deferredBy string\n recycleHook func(string)error'],
  ['const arcLive=3','const arcLive=3\nconst arcIdleGrace=25*time.Millisecond'],
  [' if err=a.recover(ctx);err!=nil{return nil,err}\n return a,nil',
   ' if err=a.recover(ctx);err!=nil{return nil,err}\n if len(a.deferred)>0{a.deferredAt=time.Now().Add(arcIdleGrace)}\n return a,nil'],
  [' if len(a.deferred)>0&&a.allowDeferred{',` if len(a.deferred)>0&&(a.allowDeferred||!time.Now().Before(a.deferredAt)){
  a.deferredBy="idle"
  if a.allowDeferred{a.deferredBy="ack"}`],
  ['  if err:=a.recycle(ctx,id,nil);err!=nil{return cycle,false,err}',`  if err:=a.recycle(ctx,id,nil);err!=nil{
   // Do not use a failed or ambiguously published spare in this process.
   a.mu.Lock();a.failed=true;a.mu.Unlock()
   return cycle,false,err
  }`],
  [' if err:=os.Remove(a.path(id));err!=nil&&!errors.Is(err,os.ErrNotExist){return err}',
   ' if err:=os.Remove(a.path(id));err!=nil&&!errors.Is(err,os.ErrNotExist){return err}\n if a.recycleHook!=nil{if err:=a.recycleHook("removed");err!=nil{return err}}'],
  [' if err=recycleCount(ctx,h,0);err!=nil{return errors.Join(err,h.Close())}',
   ' if err=recycleCount(ctx,h,0);err!=nil{return errors.Join(err,h.Close())}\n if a.recycleHook!=nil{if err=a.recycleHook("verified-spare");err!=nil{return errors.Join(err,h.Close())}}'],
  [' f.db,f.status,f.rows=h,"empty",0',
   ' f.db,f.status,f.rows=h,"empty",0\n if a.recycleHook!=nil{if err=a.recycleHook("committed-spare");err!=nil{return err}}'],
]);
edit('research_archive_restart_test.go',[
  [' EmptyAtReady int',' EmptyAtReady int\n DeferredBy string'],
  ['   r.DeferredUS=a.deferredUS','   r.DeferredUS=a.deferredUS\n   r.DeferredBy=a.deferredBy'],
]);
