import {readFileSync,writeFileSync} from 'node:fs';
const path='internal/store/libravdbstore/research_archive_recycle_test.go';
let src=readFileSync(path,'utf8');
function replace(a,b){
  if(src.split(a).length!==2)throw Error('Nonunique anchor: '+a);
  src=src.replace(a,b);
}
replace(' closed,unavailable bool',' closed,unavailable bool\n useBatch,usePrepared bool\n preparedUsed bool');
replace('p=&archiveRecycleLab{root:root,db:db}',`p=&archiveRecycleLab{root:root,db:db,
  useBatch:os.Getenv("EF_ARCHIVE_BATCH_HINT")=="1",usePrepared:os.Getenv("EF_ARCHIVE_SPARE_HINT")=="1"}`);
replace('  return p,nil\n }\n state,err:=p.state(ctx)',`  if p.usePrepared{if err=p.prepareSpare(ctx);err!=nil{return nil,err}}
  return p,nil
 }
 state,err:=p.state(ctx)`);
replace(' for _,r:=range rs{\n  var input laneProbePayload',` if p.useBatch{
  writes:=make([]ResearchEventWrite,0,len(rs))
  for _,r:=range rs{
   var payload laneProbePayload
   if err=json.Unmarshal(r.Payload,&payload);err!=nil{return errors.Join(err,stage.Close())}
   writes=append(writes,ResearchEventWrite{Event:payload.Event,Vector:payload.Vector,Digest:r.Digest})
  }
  results,writeErr:=stage.PutResearchEventBatch(ctx,writes)
  if writeErr!=nil||len(results)!=recycleRows{return errors.Join(fmt.Errorf("unproved batch: %v",writeErr),stage.Close())}
  for _,r:=range results{if r.Duplicate{return errors.Join(errors.New("duplicate stage record"),stage.Close())}}
 }else{
 for _,r:=range rs{
  var input laneProbePayload`);
replace(' if err=stage.Close();err!=nil{return err}',' }\n if err=stage.Close();err!=nil{return err}');
replace('func(p *archiveRecycleLab)finishRecycle(ctx context.Context)error{',`func(p *archiveRecycleLab)prepareSpare(ctx context.Context)error{
 if _,err:=os.Lstat(p.path(3));!errors.Is(err,os.ErrNotExist){return errors.New("prepared path already present")}
 h,err:=p.open(3,false)
 if err!=nil{return err}
 return errors.Join(recycleCount(ctx,h,0),h.Close())
}
func(p *archiveRecycleLab)finishRecycle(ctx context.Context)error{`);
replace(' p.step("removed")\n h,err:=p.open(0,false)',` p.step("removed")
 if p.usePrepared{
  err:=os.Rename(p.path(3),p.path(0))
  if err!=nil&&!errors.Is(err,os.ErrNotExist){return err}
  p.preparedUsed=err==nil
 }
 h,err:=p.open(0,p.preparedUsed)`);
writeFileSync(path,src);
