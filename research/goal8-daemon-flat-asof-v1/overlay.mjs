import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const root='internal/store/libravdbstore/';
function edit(file,apply){
  let source=readFileSync(file,'utf8');
  apply((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  },source);
  writeFileSync(file,source);
}
if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  edit(file,one=>{
    const from='order:=[]string{"fast-wake-pair-boot","fast-wake-pair-flat-boot","fast-wake-pair-large-boot","fast-wake-pair-flat-large-boot"}';
    one(from,'order:=[]string{"fast-wake-pair-flat-boot","fast-wake-pair-flat-asof-boot","fast-wake-pair-flat-large-boot","fast-wake-pair-flat-large-asof-boot"}');
  });
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_FLAT_ASOF_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  copyFileSync(join(process.env.EF_FLAT_ASOF_STUDY,'asof.go.txt'),root+'research_daemon_flat_asof.go');
  edit(root+'store.go',(one,s)=>{
    const lock='s.eventMu.Lock()';
    assert.equal(s.split(lock).length-1,5,'event mutation inventory changed');
    one(s,s.replaceAll(lock,lock+'\n if flatAsOfEnabled{s.flatAsOfView=nil}'));
    one('type Store struct {','type Store struct {\n flatAsOfMu sync.Mutex\n flatAsOfView *flatAsOfCatalog\n flatAsOfStats flatAsOfMetrics');
    one('live := collection.Stats(ctx).LiveRecordCount\n\tprobe :=',`live := collection.Stats(ctx).LiveRecordCount
 if out,ok:=s.researchFlatAsOf(ctx,collection,tenantID,vector,availableBy,limit,live);ok{return out,nil}
 probe :=`);
    one('return s.db.Vacuum(ctx)',`
 if flatAsOfEnabled{
  s.eventMu.Lock()
  defer s.eventMu.Unlock()
  s.flatAsOfView=nil
 }
 return s.db.Vacuum(ctx)`);
  });
  edit(root+'research_capture_group.go',one=>{
    const a='recordIngestMotion(s.ingestMotion, version, job.at)';
    one('var keys [captureGroupLimit]recordKey','var keys [captureGroupLimit]recordKey\n var flatAsOfCollections [captureGroupLimit]*libra.Collection');
    one('record, err := coll.Get(ctx, job.id)','if flatAsOfEnabled{flatAsOfCollections[i]=coll}\n record, err := coll.Get(ctx, job.id)');
    one(a,a+'\n if flatAsOfEnabled{s.noteFlatAsOfCapture(ctx,flatAsOfCollections[j],job)}');
    one('return uncertain','if flatAsOfEnabled&&uncertain!=nil{s.flatAsOfView=nil}\n return uncertain');
  });
  edit(root+'research_daemon_delta_oracle.go',one=>{
    one('DurationNS int64','DurationNS int64\n FlatAsOf flatAsOfReport');
    one('proof.Distinct=len(distinct)','proof.FlatAsOf=s.flatAsOfStats.snapshot()\n proof.Distinct=len(distinct)');
    one('e.AvailableAt=at','e.AvailableAt=at\n if flatAsOfEnabled{at=time.Unix(1699999999,1).UTC();e.AvailableAt=at}');
    one('if d,err:=s.Delete(ctx,tenant,e.ID);',`if flatAsOfEnabled{
 if got,err:=s.Search(ctx,tenant,e.Embedding,at.Add(-time.Nanosecond),20);err!=nil||len(got)!=0{
  return nil,fmt.Errorf("wrong pre-backfill cutoff count %d: %v",len(got),err)
 }
 with,err:=s.Search(ctx,tenant,e.Embedding,at,20)
 if err!=nil{return nil,err}
 saw:=false
 for _,r:=range with{if r.Event.ID==e.ID{saw=true}}
 if !saw||len(with)!=1{return nil,fmt.Errorf("eligible backfill partial top-K count %d",len(with))}
 }
 if d,err:=s.Delete(ctx,tenant,e.ID);`);
    one('return map[string]bool{"backfill":true,"retired":true},nil',`if flatAsOfEnabled{
 after,err:=s.Search(ctx,tenant,e.Embedding,at,20)
 if err!=nil||len(after)!=0{return nil,fmt.Errorf("retired count %d: %v",len(after),err)}
 for _,r:=range after{if r.Event.ID==e.ID{return nil,fmt.Errorf("retired record returned by search")}}
 empty,err:=s.Search(ctx,tenant,e.Embedding,time.Unix(1699999999,0).UTC(),20)
 if err!=nil||len(empty)!=0{return nil,fmt.Errorf("all-future scan returned %d: %v",len(empty),err)}
 }
 return map[string]bool{"backfill":true,"retired":true},nil`);
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"asof"){cmd.Env=append(cmd.Env,"EF_LAB_FLAT_ASOF=1")}\n if reopen{cmd.Env=append');
  });
}
