import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function change(file,apply){
 let src=readFileSync(file,'utf8');
 apply((a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b);});
 writeFileSync(file,src);
}
change('mix.go',one=>{
 one('out:=markerResult{P:make([]float64,len(trigger))}',`return delayedMixWithFence(trigger,slots,delay,mode,0,read,nil)
}

type fenceTrace struct {cuts int}

func delayedMixWithFence(trigger []float64,slots []int,delay,mode,fence int,read func(int,int)int,witness *fenceTrace) markerResult {
 out:=markerResult{P:make([]float64,len(trigger))}
 globalFloor,positiveFloor,priorNegative:=-1,-1,-1000
 quiet:=0
 advance:=func(dst *int,issue int){
  if issue<=*dst{return}
  *dst=issue
  if witness!=nil{witness.cuts++}
 }`);
 one('for t,signal:=range trigger{',`for t,signal:=range trigger{
  if signal<=.4{
   quiet++
   if fence==1&&quiet==4{advance(&globalFloor,t-3)}
  }else{
   if fence==2&&quiet>=4{advance(&globalFloor,t)}
   quiet=0
  }`);
 one('bit:=read(q.at,t)','bit:=read(q.at,t)\n if q.at<globalFloor{continue}');
 one('if bit==0 {continue}',`if fence==3{
  if bit<0{
   if q.at-priorNegative<48{advance(&positiveFloor,q.at)}
   priorNegative=q.at
  }else{priorNegative=-1000}
 }
 if bit==0{continue}`);
 one('if latest.bit!=0&&t-latest.sample<16 {','if latest.bit!=0&&latest.sample>=globalFloor&&t-latest.sample<16 {');
 one('if age>=48{continue}','if age>=48||m.sample<globalFloor||(m.bit>0&&m.sample<positiveFloor){continue}');
});
change('label_test.go',one=>{
 one('func TestDelayedMixStudy(t *testing.T)','func TestDelayedFenceStudy(t *testing.T)');
 one('481000;seed<481256','482500;seed<482756');
 for(const s of ['Loss [5]float64','NS [5]int64','Votes [5]int'])one(s,s.replace('[5]','[6]'));
 one('Votes [6]int','Votes, Cuts [6]int');
 one('for arm:=0;arm<5;arm++{','for arm:=0;arm<6;arm++{');
 one('if arm==0{forecast=pacedLabels(trigger.p,lag,1,read)}else{forecast=delayedMix(trigger.p,slots,lag,arm-1,read)}',`
  var trace fenceTrace
  switch arm{
  case 0:forecast=pacedLabels(trigger.p,lag,1,read)
  case 1:forecast=delayedMix(trigger.p,slots,lag,0,read)
  default:forecast=delayedMixWithFence(trigger.p,slots,lag,1,arm-2,read,&trace)
  }
  row.Cuts[arm]=trace.cuts`);
 one('DELAYED_MIX %s','DELAYED_FENCE %s');
});
