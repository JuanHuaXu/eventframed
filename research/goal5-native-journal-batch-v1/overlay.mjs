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
const h=dir+'handler_test.go';
edit(h,[
 [' "testing"',' "testing"\n "sync"\n "sync/atomic"'],
 ['type handlerArchiveStore struct{','type handlerArchiveStore struct{\n batch *archiveReadyJournal'],
 [' lockStart:=time.Now()',' if s.batch!=nil{return s.batch.offer(ctx,j,data,entered)}\n lockStart:=time.Now()'],
 [' defer s.a.mu.Unlock()\n var old []byte',
  ' defer s.a.mu.Unlock()\n return s.archiveWriteJournal(ctx,ctx,s.a.db,j,data,entered,lockStart,locked)\n}\n\nfunc(s handlerArchiveStore) archiveWriteJournal(ctx,sqlCtx context.Context, db archiveJournalSQL,j model.BayesianJournalEntry,data []byte,entered,lockStart,locked time.Time)error{\n var old []byte'],
 ['s.a.db.QueryRowContext(ctx,"SELECT payload FROM handler_journal WHERE id=?",j.ID)',
  'db.QueryRowContext(sqlCtx,"SELECT payload FROM handler_journal WHERE id=?",j.ID)'],
 ['err=db.QueryRowContext(sqlCtx,"SELECT payload FROM handler_journal WHERE id=?",j.ID)',
  'err:=db.QueryRowContext(sqlCtx,"SELECT payload FROM handler_journal WHERE id=?",j.ID)'],
 ['s.a.db.QueryRowContext(ctx,"SELECT count(*) FROM handler_journal")','db.QueryRowContext(sqlCtx,"SELECT count(*) FROM handler_journal")'],
 ['s.a.db.ExecContext(ctx,"INSERT INTO handler_journal VALUES(?,?)",j.ID,data)','db.ExecContext(sqlCtx,"INSERT INTO handler_journal VALUES(?,?)",j.ID,data)'],
 [' h.runtime,err=service.New(h.adapter,enc,cfg)',
  ' if archiveReadyJournalEnabled{h.adapter.batch=newArchiveReadyJournal(h.adapter)}\n h.runtime,err=service.New(h.adapter,enc,cfg)'],
 [' if h.runtime!=nil{err=h.runtime.Close()}',' if h.adapter.batch!=nil{h.adapter.batch.close()}\n if h.runtime!=nil{err=h.runtime.Close()}'],
]);
writeFileSync(h,readFileSync(h,'utf8')+'\n'+readFileSync(new URL('./batch.go.txt',import.meta.url),'utf8'));
const A='"exactdirect-50"',B='"exactbatch-50"';
edit(dir+'handler_load_test.go',[
 ['[]string{"exactfull-50","exactsuffix-50","exactsuffix-50","exactfull-50","exactfull-50","exactsuffix-50","exactsuffix-50","exactfull-50"}',
  '[]string{'+[A,B,B,A,A,B,B,A].join(',')+'}'],
 ['"2741","2753","2777","2791"}[i/2]','"2801","2843","2851","2861"}[i/2]'],
 ['journalSuffix:="0"','journalSuffix:="0";journalBatch:="0"'],
 ['recallWidth="4";if policy=="exactsuffix"{journalSuffix="1"}',
  'recallWidth="4";journalSuffix="1";if policy=="exactbatch"{journalBatch="1"}'],
 ['"EF_ARCHIVE_JOURNAL_SUFFIX="+journalSuffix,','"EF_ARCHIVE_JOURNAL_SUFFIX="+journalSuffix,"EF_ARCHIVE_JOURNAL_BATCH="+journalBatch,'],
 ['JournalSuffix bool','JournalSuffix bool\n JournalBatch bool\n BatchOffers,BatchGroups,BatchMulti,BatchWrites,BatchCommitted,BatchOK,BatchRefused,BatchPeak uint64'],
 ['r.JournalSuffix=labArchiveJournalSuffix',
  'r.JournalSuffix=labArchiveJournalSuffix;r.JournalBatch=archiveReadyJournalEnabled\n if b:=h.adapter.batch;b!=nil{r.BatchOffers,r.BatchGroups,r.BatchMulti,r.BatchWrites,r.BatchCommitted,r.BatchOK,r.BatchRefused,r.BatchPeak=b.offers.Load(),b.groups.Load(),b.multi.Load(),b.writes.Load(),b.committed.Load(),b.ok.Load(),b.refused.Load(),b.peak.Load()}'],
 ['testArchiveJournalSuffix(t)','testArchiveJournalSuffix(t)\n testArchiveReadyJournal(t)'],
]);
