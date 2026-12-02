import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/research_archive_';
function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  assert.equal(s.split(a).length,2,path+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
edit(dir+'start_test.go',[
 ['scanned int;','scanned int; begin,opened,done time.Time;'],
 [' verify:=func(i int){',' phaseZero:=time.Now()\n verify:=func(i int){'],
 ['  if w.db,w.err=a.open(w.id,true);w.err!=nil{return}',
  '  w.begin=time.Now()\n  defer func(){w.done=time.Now()}()\n  w.db,w.err=a.open(w.id,true)\n  w.opened=time.Now()\n  if w.err!=nil{return}'],
 [' case "reuse4":workers=4',' case "reuse4":workers=4\n case "reuse6":workers=6'],
 [' for _,w:=range work{',' for i,w:=range work{\n  if w.err==nil{\n   stem:=fmt.Sprintf("sealedFile%d",i)\n   scopedprobe.AddMicros(ctx,stem+"Begin",w.begin.Sub(phaseZero))\n   scopedprobe.AddMicros(ctx,stem+"Open",w.opened.Sub(w.begin))\n   scopedprobe.AddMicros(ctx,stem+"Proof",w.done.Sub(w.opened))\n   scopedprobe.AddMicros(ctx,stem+"End",w.done.Sub(phaseZero))\n  }'],
 [' var first error',' scopedprobe.AddCount(ctx,"sealedFileCount",len(work))\n scopedprobe.AddCount(ctx,"sealedWorkers",workers)\n var first error'],
]);
edit(dir+'start_reuse_test.go',[
 ['mode=="reuse2"||mode=="reuse4"','mode=="reuse2"||mode=="reuse4"||mode=="reuse6"'],
]);
const A='"exact4-50"',B='"exact2-50"',C='"exact6-50"';
edit(dir+'handler_load_test.go',[
 ['[]string{"exactlegacy-50","exactscan-50","exactscan-50","exactlegacy-50","exactlegacy-50","exactscan-50"}',
  '[]string{'+[A,B,C,B,C,A,C,A,B].join(',')+'}'],
 ['"2903","2917","2927"}[i/2]','"2953","2957","2963"}[i/3]'],
 ['journalBatch="1";if policy=="exactscan"{sealedScan="1"}',
  'journalBatch="1";sealedScan="1";startupMode="reuse"+strings.TrimPrefix(policy,"exact")'],
]);
