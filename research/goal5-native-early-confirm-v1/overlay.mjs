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
edit(dir+'handler_test.go',[
 [' if os.Getenv("EF_ARCHIVE_EARLY_STALE")=="1"{\n  h.adapter.early,err=newArchiveEarlyJournalGuard(ctx,h.a.db)\n  if err!=nil{_ =meta.Close();return nil,err}\n  h.a.traceEarly=true\n }',
  ' preloadMode:=os.Getenv("EF_ARCHIVE_EARLY_STALE")\n if preloadMode=="1"||preloadMode=="preload"{\n  measure:=scopedprobe.Start(ctx,"earlyPreload")\n  guard,loadErr:=newArchiveEarlyJournalGuard(ctx,h.a.db)\n  measure()\n  if loadErr!=nil{_ =meta.Close();return nil,loadErr}\n  scopedprobe.AddCount(ctx,"earlyPreloadIDs",len(guard.ids))\n  if preloadMode=="1"{h.adapter.early=guard;h.a.traceEarly=true}\n }'],
]);
const A='"exactbase-50"',B='"exactpreload-50"',C='"exactearly-50"';
edit(dir+'handler_load_test.go',[
 ['[]string{"exactbase-50","exactearly-50","exactearly-50","exactbase-50","exactbase-50","exactearly-50"}',
  '[]string{'+[A,B,C,B,C,A,C,A,B].join(',')+'}'],
 ['"3041","3061","3079"}[i/2]','"3109","3121","3137"}[i/3]'],
 ['if policy=="exactearly"{earlyStale="1"}',
  'if policy=="exactearly"{earlyStale="1"};if policy=="exactpreload"{earlyStale="preload"}'],
]);
