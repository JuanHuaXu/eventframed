import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {fit,lag} from './design.mjs';

const calibration=fit();
const seed=block=>(0xcfa0b34d+Math.imul(block,0x9e3779b9))>>>0;
const toGo=x=>Array.isArray(x)?'{'+x.map(toGo).join(',')+'}':x;
const tapes=Array.from({length:2},(_,w)=>Array.from({length:4},(_,b)=>
  Array.from({length:64},(_,i)=>lag(seed(b),i,i%2,w===1))));
writeFileSync('completionlab/queue_lab.go',readFileSync('completionlab/queue_lab.go','utf8')
  .replace(/func arrivalLag[\s\S]*$/,`var heldOutLags=[2][4][64]int${toGo(tapes)}
func arrivalLag(world string, block,i,spacing int)int{
 if spacing!=12{panic("unexpected issue spacing")}
 w:=0
 if world=="delayed"{w=1}
 return heldOutLags[w][block][i]
}
var phasedSlots=[2][]int${toGo(calibration.map(p=>p.timer.slots))}
var forecastSlots=[2][]int${toGo(calibration.map(p=>p.forecast.slots))}
func plannedSlots(arm string,context int)[]int{
 switch arm{
 case "timer":return phasedSlots[context]
 case "forecast":return forecastSlots[context]
 default:return []int{12,24,36,48,56}
 }
}
`));
const file='completionlab/loaded_test.go';
let src=readFileSync(file,'utf8');
function one(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b);}
const head=src.indexOf('func TestTauArrivalQueue('),end=src.indexOf('func runLoaded(',head);
assert.ok(head>=0&&end>head);
one(src.slice(head,end),`func TestTauForecastLoadedV2(t *testing.T){
 for block:=range 4{
  for _,world:=range []string{"stable","delayed"}{
   arms:=[]string{"fixed","timer","forecast"}
   for pos:=range arms{
    arm:=arms[(block+pos)%len(arms)]
    t.Run(fmt.Sprintf("%d/%s/%s",block,world,arm),func(t *testing.T){runLoaded(t,block,world,arm,12)})
   }
  }
 }
}

`);
one('use:=arm\n\t\tuse="fixed"\n\t\tbegin=time.Now()\n\t\tfor _,offset:=range resultSlots(use,i%2==0)',
    'begin=time.Now()\n\t\tfor _,offset:=range plannedSlots(arm,i%2)');
one('if second,ok:=nextReady(q,arm=="collection");ok{','if second,ok:=nextReady(q,false);ok{');
one('"arrived":arrived,"paired":paired',`"observation":func()[]int64{
  out:=make([]int64,len(observed))
  for i,t:=range observed{if !t.IsZero(){out[i]=t.Sub(start).Nanoseconds()}}
  return out
 }(),"arrived":arrived,"paired":paired`);
writeFileSync(file,src);
