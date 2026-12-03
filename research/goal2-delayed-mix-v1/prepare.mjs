import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file='label_test.go';
let src=readFileSync(file,'utf8');
function one(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b);}
one('func TestPacedLabelStudy(t *testing.T)','func TestDelayedMixStudy(t *testing.T)');
one('432000;seed<432512','481000;seed<481256');
one('clean,imperfect:=make([]int,len(y)),make([]int,len(y))',`clean,imperfect,selected:=make([]int,len(y)),make([]int,len(y)),make([]int,len(y))
 srng:=rand.New(rand.NewSource(int64(seed)+29989))
 clock:=rand.New(rand.NewSource(int64(seed)+1979321))
 slots:=make([]int,len(y)/16)
 for b:=range slots{slots[b]=16*b+clock.Intn(16)}`);
one('imperfect[i]=bit',`imperfect[i]=bit
 s:=clean[i]
 if srng.Float64()<.10{s=-s}
 miss:=.10
 if truth{miss=.45}
 if srng.Float64()<miss{s=0}
 selected[i]=s`);
one('[]int{2,8,2}','[]int{2,8,2,8}');
one('if scenario==2{visible=imperfect}','if scenario==2{visible=imperfect}\n if scenario==3{visible=selected}');
for(const name of ['Loss [3]float64','NS [3]int64','Votes [3]int'])one(name,name.replace('[3]','[5]'));
one('for arm:=0;arm<3;arm++{','for arm:=0;arm<5;arm++{');
one('forecast:=pacedLabels(trigger.p,lag,arm,func(issue,_ int)int{return visible[issue]})',`
 read:=func(issue,tick int)int{
  if tick!=issue+lag{t.Fatal("receipt used at wrong tick")}
  return visible[issue]
 }
 var forecast markerResult
 if arm==0{forecast=pacedLabels(trigger.p,lag,1,read)}else{forecast=delayedMix(trigger.p,slots,lag,arm-1,read)}
 if forecast.Requests!=32{t.Fatal("changed acquisition count")}`);
one('PACED_LABEL %s','DELAYED_MIX %s');
writeFileSync(file,src);
