import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  assert.equal(s.split(a).length,2,path+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
edit(dir+'window_probe_test.go',[
 [' Band string',' Band string\n Revision int'],
 [' Band:windowBand(mark,submit,lockStart),',' Band:windowBand(mark,submit,lockStart),Revision:r.Revision,'],
]);
edit(dir+'handler_test.go',[
 ['  for range 3{\n   if canWait{',
  '  allowExtra:=os.Getenv("EF_ARCHIVE_BONUS_RETRY")=="1"\n  witness,_:=ctx.Value(archiveConflictKey{}).(*[]archiveConflictWindow)\n  last:=0\n  for attempt:=range 5{\n   if canWait{'],
 ['   packet,err:=h.runtime.Recall(context.WithValue(ctx,handlerArchiveViewKey{},v),q)\n   v.release()\n   if !errors.Is(err,store.ErrStaleSnapshot)||ctx.Err()!=nil{return packet,err}',
  '   before:=0;if witness!=nil{before=len(*witness)}\n   attemptCtx:=ctx\n   var cancel context.CancelFunc\n   if attempt>=3{deadline,_:=ctx.Value(archivePendingDeadlineKey{}).(time.Time);attemptCtx,cancel=context.WithDeadline(ctx,deadline);scopedprobe.Count(ctx,"bonusStarted")}\n   packet,err:=h.runtime.Recall(context.WithValue(attemptCtx,handlerArchiveViewKey{},v),q)\n   if cancel!=nil{cancel()}\n   v.release()\n   if !errors.Is(err,store.ErrStaleSnapshot)||ctx.Err()!=nil{\n    if attempt>=3&&err==nil{scopedprobe.Count(ctx,"bonusSucceeded")}\n    if attempt>=3&&errors.Is(err,context.DeadlineExceeded)&&ctx.Err()==nil{return model.ContextPacket{},store.ErrStaleSnapshot}\n    return packet,err\n   }\n   if attempt>=2{\n    if !allowExtra||attempt==4{break}\n    rev,reason:=archiveBonusRetry(ctx,witness,before,last,len(v.rows),time.Now())\n    scopedprobe.Count(ctx,reason)\n    if rev==0{break};last=rev\n   }'],
]);
const h=dir+'handler_load_test.go';
edit(h,[
 ['[]string{"exact4-50","exact2-50","exact6-50","exact2-50","exact6-50","exact4-50","exact6-50","exact4-50","exact2-50"}',
  '[]string{"exactbase-50","exactretry-50","exactretry-50","exactbase-50","exactbase-50","exactretry-50","exactretry-50","exactbase-50"}'],
 ['"2953","2957","2963"}[i/3]','"3001","3011","3019","3037"}[i/2]'],
 ['sealedScan:="0"','sealedScan:="0";bonusRetry:="0"'],
 ['startupMode="reuse"+strings.TrimPrefix(policy,"exact")','startupMode="reuse6";if policy=="exactretry"{bonusRetry="1"}'],
 ['"EF_ARCHIVE_SEALED_SCAN="+sealedScan,','"EF_ARCHIVE_SEALED_SCAN="+sealedScan,"EF_ARCHIVE_BONUS_RETRY="+bonusRetry,'],
 ['JournalBatch bool','JournalBatch bool\n BonusRetry bool'],
 ['r.JournalSuffix=labArchiveJournalSuffix','r.BonusRetry=os.Getenv("EF_ARCHIVE_BONUS_RETRY")=="1"\n r.JournalSuffix=labArchiveJournalSuffix'],
 ['testArchiveInventoryRecords(t)','testArchiveInventoryRecords(t)\n testArchiveBonusRetry(t)'],
]);
writeFileSync(h,readFileSync(h,'utf8')+'\n'+readFileSync(new URL('./retry.go.txt',import.meta.url),'utf8'));
