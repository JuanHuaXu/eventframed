import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_NATIVE_READ_STUDY;
function edit(file,patch){
  let source=readFileSync(file,'utf8');
  patch((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}
if(process.argv[2]!=='apply'){
  const base=process.argv[2];
  copyFileSync(join(here,'view.go.txt'),join(base,'fresh.go.txt'));
  const file=join(base,'overlay.mjs');
  writeFileSync(file,readFileSync(file,'utf8')+`
if(process.argv[2]==='apply')await import(${JSON.stringify(pathToFileURL(join(here,'overlay.mjs')).href)});
`);
  edit(join(base,'run.sh'),one=>one('node "$study/score.mjs" "$out" > "$out/summary.json"',''));
}else{
  edit('libra/internal/index/flat/core.go',one=>{
    const search='func (idx *Core) SearchBorrowed(ctx context.Context, query record.VectorView, k int, filter interface{ Test(uint64) bool }) (*ResultSet, error) {';
    one(search,search+`
 return idx.ResearchSearchPinned(ctx,query,k,filter,nil)
}

// ResearchSearchPinned borrows the caller's still-live root and takes a
// separate lease for returned results. A nil root selects the live index.
func (idx *Core) ResearchSearchPinned(ctx context.Context,query record.VectorView,k int,filter interface{ Test(uint64) bool },pinned *record.Generation)(*ResultSet,error){`);
    one('\tsnapshot := idx.Snapshot()\n\tif k == 0 {','\tsnapshot := pinned\n if snapshot==nil{snapshot=idx.Snapshot()}else{snapshot=snapshot.Acquire()}\n\tif k == 0 {');
  });
  edit('libra/internal/index/interfaces.go',one=>{
    one('"fmt"','"fmt"\n "math"');
    const marker='// Search adapts the search results from Flat to interface types';
    one(marker,`type ResearchFlatPin struct{core *flat.Core;root *record.Generation}

func(w *flatWrapper) ResearchPinFlat(capBytes int64)(*ResearchFlatPin,int64){
 // Collection read locking prevents index replacement between these calls.
 charge:=w.core.MemoryUsage()
 if charge<0||charge>capBytes{return nil,charge}
 root:=w.core.Snapshot()
 if root==nil{return nil,charge}
 return &ResearchFlatPin{w.core,root},charge
}
func(p *ResearchFlatPin) Close(){p.root.Release();p.root=nil}
func(p *ResearchFlatPin) VerifyStorageRow(id string,ordinal uint32,version uint64,vector []float32)bool{
 ref:=p.root.ByOrdinal(ordinal)
 if !p.root.Visible(ref)||string(ref.ID().Bytes())!=id||ref.Version()!=0&&ref.Version()!=version{return false}
 values:=ref.Vector().Float32s()
 if len(values)!=len(vector){return false}
 for i,v:=range values{if math.Float32bits(v)!=math.Float32bits(vector[i]){return false}}
 return true
}
func(p *ResearchFlatPin) Search(ctx context.Context,query []float32,k int,mask GraphFilter)([]*SearchResult,error){
 set,err:=p.core.ResearchSearchPinned(ctx,record.BorrowVector(query),k,mask,p.root)
 if err!=nil{return nil,err}
 defer set.Close()
 results:=make([]*SearchResult,set.Len())
 for i:=range results{
  ref,score:=set.At(i)
  results[i]=&SearchResult{ID:string(ref.ID().Bytes()),Score:score,Version:ref.Version(),Ordinal:ref.Ordinal()}
 }
 return results,nil
}

`+marker);
  });
  edit('libra/libravdb/collection.go',one=>{
    const marker='// Search finds the k most similar vectors to the query vector.';
    one(marker,`type ResearchFlatView struct{pin *index.ResearchFlatPin;metric DistanceMetric}
func(c *Collection) ResearchPinFlat(capBytes int64)(*ResearchFlatView,int64){
 c.mu.RLock()
 defer c.mu.RUnlock()
 if c.closed||c.shards!=nil||c.config.IndexType!=Flat||c.config.Metric!=CosineDistance{return nil,0}
 p,ok:=c.index.(interface{ResearchPinFlat(int64)(*index.ResearchFlatPin,int64)})
 if !ok{return nil,0}
 pinned,n:=p.ResearchPinFlat(capBytes)
 if pinned==nil{return nil,n}
 return &ResearchFlatView{pinned,c.config.Metric},n
}
func(v *ResearchFlatView) Close(){v.pin.Close()}
func(v *ResearchFlatView) VerifyStorageRow(row Record)bool{
 return v.pin.VerifyStorageRow(row.ID,row.Ordinal,row.Version,vectorForIndex(v.metric,row.Vector))
}
func(v *ResearchFlatView) Search(ctx context.Context,q []float32,k int,filter GraphFilter)([]*SearchResult,error){
 raw,err:=v.pin.Search(ctx,vectorForIndex(v.metric,q),k,filter)
 if err!=nil{return nil,err}
 results:=make([]*SearchResult,len(raw))
 for i,r:=range raw{results[i]=&SearchResult{ID:r.ID,Version:r.Version,Ordinal:r.Ordinal,Score:r.Score}}
 normalizePublicSearchResults(v.metric,results)
 return selectTopKSearchResults(results,k),nil
}

`+marker);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('[]int{84726019,90368130}','[]int{60421837,90270184}');
    if(process.env.EF_NATIVE_PIN_ORACLE_CONTROL==='1'){
      one('[]int{60421837,90270184}','[]int{60421837}');
      const a='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot"}';
      one(a,'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot"}');
    }
  });
  edit('internal/store/libravdbstore/research_daemon_delta_oracle.go',one=>{
    one('if fixedReadEnabled{s.fixedRead.clear()}','// Keep the serving generation pinned through the parity probes.');
    one('native,serr:=json.Marshal(got)',`fixedCut:=cut.Add(time.Minute)
    expected,expectedErr:=s.Search(ctx,tenant,q,fixedCut,k)
    if expectedErr!=nil{return nil,expectedErr}
    native,serr:=json.Marshal(expected)`);
    one('cached,g,d,used,err:=s.ResearchFixedRead(ctx,tenant,q,asOf,k)','cached,g,d,used,err:=s.ResearchFixedRead(ctx,tenant,q,fixedCut,k)');
    one('if snapshotErr!=nil||beforeErr!=nil||controlErr!=nil||d!=current||string(beforeGraph)!=string(controlGraph){',`if !used||err!=nil{return nil,fmt.Errorf("pinned route unavailable: %v; %s",err,s.fixedRead.failure())}
     if snapshotErr!=nil||beforeErr!=nil||controlErr!=nil||d!=current||string(beforeGraph)!=string(controlGraph){`);
    one('if err:=s.researchCheckFreshReadEpoch(ctx,tenant,e);err!=nil{return nil,err}',`if err:=s.researchCheckFreshReadEpoch(ctx,tenant,e);err!=nil{return nil,err}
  s.fixedRead.clear()`);
  });
  edit('internal/store/libravdbstore/store.go',one=>{
    one('return s.db.Vacuum(ctx)','if fixedReadEnabled{s.fixedRead.clear()}\n return s.db.Vacuum(ctx)');
    one('return s.db.Close()','if fixedReadEnabled{s.fixedRead.clear()}\n return s.db.Close()');
  });
  if(process.env.EF_NATIVE_PIN_CONTROL_LOG){
    const cache=process.env.EF_NATIVE_PIN_CONTROL_CACHE;
    assert.ok(cache?.startsWith('/tmp/ef-daemon-native-read.'),'expected disposable Go cache');
    const env={...process.env,GOCACHE:cache,GOPROXY:'off',GOSUMDB:'off',GOTOOLCHAIN:'local',GOTELEMETRY:'off',GOWORK:'off',GOMAXPROCS:'4'};
    const replace=spawnSync('go',['mod','edit','-replace=github.com/xDarkicex/libravdb=./libra','-replace=modernc.org/sqlite=./sqlite','-replace=modernc.org/libc=./libc'],{encoding:'utf8',env});
    assert.equal(replace.status,0,replace.stderr);
    copyFileSync(join(process.env.pairStudy,'pair.go.txt'),'internal/store/libravdbstore/research_daemon_graph_pair.go');
    copyFileSync(join(here,'lease_test.go.txt'),'internal/store/libravdbstore/research_pinned_cut_test.go');
    const fmt=spawnSync('gofmt',['-w','internal/journalgen','internal/store/libravdbstore'],{encoding:'utf8',env});
    assert.equal(fmt.status,0,fmt.stderr);
    const result=spawnSync('go',['test','-mod=readonly','-race','-count=1','-v','-run','^TestResearchPinnedCutRetirement$','./internal/store/libravdbstore'],{
      encoding:'utf8',env
    });
    writeFileSync(process.env.EF_NATIVE_PIN_CONTROL_LOG,(result.stdout??'')+(result.stderr??''));
    if(result.error)throw result.error;
    process.exit(result.status===0?73:1);
  }
}
