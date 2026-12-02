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
edit('internal/store/libravdbstore/research_repeated_archives_test.go',[
 [' pendingNotice atomic.Pointer[archivePendingNotice]',
  ' pendingNotice atomic.Pointer[archivePendingNotice]\n earlyPublication atomic.Pointer[archiveEarlyPublication]\n traceEarly bool'],
 [' a.publishedAt[rev]=time.Now()',
  ' a.publishedAt[rev]=time.Now()\n if a.traceEarly{a.earlyPublication.Store(&archiveEarlyPublication{rev,input.Event.AvailableAt,a.publishedAt[rev]})}'],
]);
const v=dir+'handler_test.go';
edit(v,[
 [' batch *archiveReadyJournal',' batch *archiveReadyJournal\n early *archiveEarlyJournalGuard'],
 [' if s.batch!=nil{return s.batch.offer(ctx,j,data,entered)}',
  ' if s.early!=nil&&s.earlyJournalReject(ctx,j){return store.ErrStaleSnapshot}\n if s.batch!=nil{return s.batch.offer(ctx,j,data,entered)}'],
 [' if archiveReadyJournalEnabled{h.adapter.batch=newArchiveReadyJournal(h.adapter)}',
  ' if os.Getenv("EF_ARCHIVE_EARLY_STALE")=="1"{\n  h.adapter.early,err=newArchiveEarlyJournalGuard(ctx,h.a.db)\n  if err!=nil{_ =meta.Close();return nil,err}\n  h.a.traceEarly=true\n }\n if archiveReadyJournalEnabled{h.adapter.batch=newArchiveReadyJournal(h.adapter)}'],
]);
writeFileSync(v,readFileSync(v,'utf8')+'\n'+readFileSync(new URL('./guard.go.txt',import.meta.url),'utf8'));
const h=dir+'handler_load_test.go';
edit(h,[
 ['[]string{"exactbase-50","exactretry-50","exactretry-50","exactbase-50","exactbase-50","exactretry-50","exactretry-50","exactbase-50"}',
  '[]string{"exactbase-50","exactearly-50","exactearly-50","exactbase-50","exactbase-50","exactearly-50"}'],
 ['"3001","3011","3019","3037"}[i/2]','"3041","3061","3079"}[i/2]'],
 ['bonusRetry:="0"','bonusRetry:="0";earlyStale:="0"'],
 ['if policy=="exactretry"{bonusRetry="1"}',
  'bonusRetry="1";if policy=="exactearly"{earlyStale="1"}'],
 ['"EF_ARCHIVE_BONUS_RETRY="+bonusRetry,','"EF_ARCHIVE_BONUS_RETRY="+bonusRetry,"EF_ARCHIVE_EARLY_STALE="+earlyStale,'],
 ['BonusRetry bool','BonusRetry bool\n EarlyStale bool'],
 ['r.BonusRetry=os.Getenv("EF_ARCHIVE_BONUS_RETRY")=="1"','r.BonusRetry=os.Getenv("EF_ARCHIVE_BONUS_RETRY")=="1";r.EarlyStale=h.adapter.early!=nil'],
 ['testArchiveBonusRetry(t)','testArchiveBonusRetry(t)\n testArchiveEarlyJournal(t)'],
]);
