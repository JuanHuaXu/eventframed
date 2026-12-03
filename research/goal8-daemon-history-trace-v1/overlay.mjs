import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

function edit(file,apply){
  let source=readFileSync(file,'utf8');
  apply((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}

if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  edit(file,one=>{
    const from='order:=[]string{"fast-wake-pair-boot","fast-wake-pair-flat-boot","fast-wake-pair-large-boot","fast-wake-pair-flat-large-boot"}';
    one(from,'order:=[]string{"fast-wake-pair-flat-large-boot","fast-wake-pair-flat-large-trace-boot","fast-wake-pair-flat-large-checkpoint-boot","fast-wake-pair-flat-large-checkpoint-trace-boot"}');
  });
  const source=readFileSync(file,'utf8');
  writeFileSync(file,source+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(process.env.EF_HISTORY_TRACE_OVERLAY).href)});
  }\n`);
}else{
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('wireRecall(p.client,input,&r,profile,o)','wireRecall(p.client,input,&r,profile&&o.Op=="audit",o)');
  });
  edit('internal/labrecall/probe.go',one=>{
    one('Attempts int',`Attempts int
 StoreSearch, EventFence, CollectionLookup, LiveLookup, NativeSearch, DecodeEligible int64
 StoreSearches, NativeSearches, Expansions int`);
  });
  edit('internal/store/libravdbstore/store.go',one=>{
    one('"github.com/JuanHuaXu/eventframed/internal/model"','"github.com/JuanHuaXu/eventframed/internal/model"\n "github.com/JuanHuaXu/eventframed/internal/labrecall"');
    const start='func (s *Store) Search(ctx context.Context, tenantID string, vector []float32, availableBy time.Time, limit int) ([]store.SearchResult, error) {';
    one(start+'\n\ts.eventMu.RLock()\n\tdefer s.eventMu.RUnlock()\n\tcollection, err := s.collection(ctx, tenantID)',start+`
 meter:=labrecall.Get(ctx)
 entered:=meter.Now()
 if meter!=nil{
  meter.StoreSearches++
  defer func(){meter.StoreSearch+=meter.Now()-entered}()
 }
 s.eventMu.RLock()
 defer s.eventMu.RUnlock()
 got:=meter.Now()
 if meter!=nil{meter.EventFence+=got-entered}
 collection, err := s.collection(ctx, tenantID)
 looked:=meter.Now()
 if meter!=nil{meter.CollectionLookup+=looked-got}`);
    one('live := collection.Stats(ctx).LiveRecordCount\n\tprobe :=',`live := collection.Stats(ctx).LiveRecordCount
 if meter!=nil{meter.LiveLookup+=meter.Now()-looked}
 probe :=`);
    one('results, searchErr := collection.Search(ctx, vector, probe)',`beforeNative:=meter.Now()
 results, searchErr := collection.Search(ctx, vector, probe)
 if meter!=nil{meter.NativeSearch+=meter.Now()-beforeNative;meter.NativeSearches++}`);
    one('out := decodeEligible(results.Results, availableBy, limit)',`beforeDecode:=meter.Now()
 out := decodeEligible(results.Results, availableBy, limit)
 if meter!=nil{meter.DecodeEligible+=meter.Now()-beforeDecode}`);
    one('probe = min(live, probe*2)','if meter!=nil{meter.Expansions++}\n probe = min(live, probe*2)');
  });
}
