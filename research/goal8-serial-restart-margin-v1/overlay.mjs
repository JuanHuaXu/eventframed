import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [mode,file]=process.argv.slice(2);
let src=readFileSync(file,'utf8');
function one(a,b){
  assert.equal(src.split(a).length,2,a);
  src=src.replace(a,()=>b);
}
if(mode==='prepare'){
  const apply='node "$confirm/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/research_compact.go';
  one(apply,`${apply}
sh "$restart_study/measure.sh" "$work" "$out" "$st"
exit 74`);
}else{
  assert.equal(mode,'blocks');
  const start=src.indexOf('func TestResearchSerialTimedRestart(t *testing.T){');
  assert.ok(start>=0);
  src=src.slice(0,start)+`func TestResearchSerialTimedRestart(t *testing.T){
 blocks:=[]struct{seed int64; width int; sealed bool}{
  {3819015081,1,false},
  {4017596883,1,false},
  {1416757200,0,false},
  {2346637153,1,true},
  {4116445869,0,false},
  {1407206945,1,true},
  {1472527130,0,true},
  {1856751185,0,true},
 }
 if os.Getenv("EF_RESTART_MARGIN_RACE")=="1"{blocks=blocks[:1]}
 for _,b:=range blocks{
  cuts:=[]string{"archive-unsealed","archive-sealed"}
  if b.sealed{cuts[0],cuts[1]=cuts[1],cuts[0]}
  for j,cut:=range cuts{
   for f:=0;f<2;f++{
    width:=(b.width+j+f)%2
    t.Run(fmt.Sprintf("%d/%s/%d",b.seed,cut,width),func(t *testing.T){serialTimedRestart(t,b.seed,width,cut)})
   }
  }
 }
}
`;
}
writeFileSync(file,src);
