import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b,count=1] of changes){
  const n=s.split(a).length;
  assert.equal(n,count+1,path+': '+a);
  s=s.replaceAll(a,()=>b);
 }
 writeFileSync(path,s);
}
const v=dir+'start_test.go';
edit(v,[
 ['type archiveStartupOverride struct{}','type archiveStartupOverride struct{}\ntype archiveInventoryKey struct{}'],
 ['import ("context";',
  'import ("context";"encoding/json";"slices";"bytes";"github.com/xDarkicex/libravdb/libravdb";"github.com/JuanHuaXu/eventframed/internal/scopedprobe";'],
 [' times []time.Time;', ' times []time.Time; scanned int;'],
 ['  w.err=recycleCount(ctx,w.db,len(w.rows))',
  '  if archiveInventoryEnabled(ctx){\n   w.times,w.err=archiveVerifyInventory(ctx,w.db,w.rows)\n   if w.err==nil{w.scanned=len(w.times);if !archiveReuseAvailability(ctx){w.times=nil}}\n   return\n  }\n  w.err=recycleCount(ctx,w.db,len(w.rows))'],
 [' for _,w:=range work{',' for _,w:=range work{\n  if w.scanned>0{scopedprobe.AddCount(ctx,"sealedScanRows",w.scanned)}'],
 ['context.WithValue(ctx,archiveStartupOverride{},parallel)',
  'context.WithValue(context.WithValue(ctx,archiveInventoryKey{},parallel),archiveStartupOverride{},parallel)',2],
]);
writeFileSync(v,readFileSync(v,'utf8')+'\n'+readFileSync(new URL('./inventory.go.txt',import.meta.url),'utf8'));
const h=dir+'handler_load_test.go';
edit(h,[
 ['[]string{"exactdirect-50","exactbatch-50","exactbatch-50","exactdirect-50"}',
  '[]string{"exactlegacy-50","exactscan-50","exactscan-50","exactlegacy-50","exactlegacy-50","exactscan-50"}'],
 ['"2879","2897"}[i/2]','"2903","2917","2927"}[i/2]'],
 ['journalBatch:="0"','journalBatch:="0";sealedScan:="0"'],
 ['if policy=="exactbatch"{journalBatch="1"}','journalBatch="1";if policy=="exactscan"{sealedScan="1"}'],
 ['"EF_ARCHIVE_JOURNAL_BATCH="+journalBatch,','"EF_ARCHIVE_JOURNAL_BATCH="+journalBatch,"EF_ARCHIVE_SEALED_SCAN="+sealedScan,'],
 ['testArchiveReadyCuts(t)','testArchiveInventoryRecords(t)'],
]);
