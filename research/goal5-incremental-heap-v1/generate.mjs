import assert from 'node:assert/strict';
import {incremental} from '../goal5-incremental-snapshot-v1/generate.mjs';

export function heapModes(base){
 let s=incremental(base);
 const edit=(a,b)=>{
  assert.equal(s.split(a).length,2,a);
  s=s.replace(a,()=>b);
 };
 edit('"context"','"context"\n "crypto/sha256"');
 edit('"reflect"','');
 edit('type rebuildRow struct {','type rebuildRow struct {\n Recorder string\n BodiesAtDrain,BuildPeakBytes,OtherPeakBytes int64');
 edit('rate int, hybrid bool) rebuildRow','rate int, hybrid, retain bool) rebuildRow');
 edit('var peak atomic.Uint64','var peak,buildingPeak,otherPeak atomic.Uint64\n var building atomic.Bool');
 edit(`for old := peak.Load(); h > old; old = peak.Load() {
			if peak.CompareAndSwap(old, h) {
				break
			}
		}`,`target:=&otherPeak
  if building.Load(){target=&buildingPeak}
  for _,dst:=range []*atomic.Uint64{&peak,target}{
   for old:=dst.Load();h>old;old=dst.Load(){if dst.CompareAndSwap(old,h){break}}
  }`);
 edit('var replies [rebuildCalls]budgetReply',`var replies [rebuildCalls]budgetReply
 var digests [rebuildCalls][32]byte`);
 edit('replies[j.i] = budgetReply{j.v.gen, time.Now(), rr.Body.Bytes(), rr.Code}',`
  finished:=time.Now()
  body:=rr.Body.Bytes()
  if rr.Code==http.StatusOK{digests[j.i]=sha256.Sum256(body)}
  if !retain{body=nil}
  replies[j.i]=budgetReply{j.v.gen,finished,body,rr.Code}`);
 edit('row := rebuildRow{Rate: rate, Calls: rebuildCalls, Arm: "block", MaxIndexes: 1}',
  'row := rebuildRow{Rate: rate, Calls: rebuildCalls, Arm: "block", MaxIndexes: 1,Recorder:"digest"}\n if retain{row.Recorder="raw"}');
 edit('next, e := NewResearchPacked(context.Background(),docs,cutoff)',`
   building.Store(true)
   next,e:=NewResearchPacked(context.Background(),docs,cutoff)
   sample()
   building.Store(false)`);
 edit('row.PeakBytes = int64(peak.Load()) - int64(base)',`
 row.PeakBytes=int64(peak.Load())-int64(base)
 row.BuildPeakBytes=int64(buildingPeak.Load())-int64(base)
 row.OtherPeakBytes=int64(otherPeak.Load())-int64(base)
 for _,r:=range replies{row.BodiesAtDrain+=int64(cap(r.raw))}`);
 edit('var latency [rebuildCalls]int',`var exact [revisions+1][3][2][32]byte
 for i,row:=range expected{for j,h:=range row{
  exact[i][j][0]=hashBudgetResponse(h,false)
  exact[i][j][1]=hashBudgetResponse(h,true)
 }}
 var latency [rebuildCalls]int`);
 edit(`var b budgetResponse
			if e := json.Unmarshal(reply.raw, &b); e != nil || !reflect.DeepEqual(b.Hits, expected[reply.gen][i%3]) {
				t.Fatal("live build result mismatch", i, e)
			}
			if b.Dense {
				row.Dense++
			}`,`want:=exact[reply.gen][i%3]
   switch digests[i]{
   case want[0]:
   case want[1]:
    if !hybrid||i%3==0{t.Fatal("unexpected dense hit")}
    row.Dense++
   default:t.Fatal("encoded view parity failed",i,reply.gen)
   }`);
 edit('shift := 5279','shift := 9613');
 edit('shift = 7151','shift = 10781');
 edit(`for pos := range 2 {
				row := loadedRebuild(t, seed,batches, qs, rate, (pair+pos)%2 == 1)`,
  `for pos:=range 4{
    arm:=(pair+pos)%4
    row:=loadedRebuild(t,seed,batches,qs,rate,arm%2==1,arm>=2)`);
 return s;
}
