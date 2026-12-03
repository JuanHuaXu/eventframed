import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_LOADED_PREWARM_STUDY;
function edit(path,patch){
  let s=readFileSync(path,'utf8');
  patch((a,b)=>{assert.equal(s.split(a).length,2,`${path}: ${a}`);s=s.replace(a,()=>b);});
  writeFileSync(path,s);
}
if(process.argv[2]!=='apply'){
  const base=process.argv[2],file=join(base,'overlay.mjs');
  // Put this before the inherited optional race runner so both paths are reproducible.
  edit(file,one=>one('if(process.env.EF_PREWARM_CONTROL_LOG){',`await import(${JSON.stringify(pathToFileURL(join(here,'overlay.mjs')).href)});
  if(process.env.EF_PREWARM_CONTROL_LOG){`));
  edit(join(base,'run.sh'),one=>one('node "$study/score.mjs" "$out" > "$out/summary.json"',''));
}else{
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('[]int{145010683,52719428}','[]int{92271407,118748728}');
    one('start:=time.Now().Add(150*time.Millisecond)','start:=time.Now().Add(1100*time.Millisecond)');
    const offer='out=append(out,daemonOffer{Op:op,ID:fmt.Sprintf("%s-%03d",op,block*n+j),Offer:int64(block*6000+at)*1e6})';
    one(offer,`offset:=block*6000+at
    if op=="capture"||op=="recall"{offset-=950}
    out=append(out,daemonOffer{Op:op,ID:fmt.Sprintf("%s-%03d",op,block*n+j),Offer:int64(offset)*1e6})`);
  });
  if(process.env.EF_PREWARM_CONTROL_LOG){
    copyFileSync(join(here,'late_test.go.txt'),'internal/store/libravdbstore/research_loaded_prewarm_test.go');
    edit(join(process.env.EF_PREWARM_STUDY,'prewarm_test.go.txt'),one=>{
      const begin='func TestResearchChargedPrewarm(t *testing.T){';
      one(begin,begin+'\n t.Run("contended_expiry",testContendedPrewarmExpiry)');
    });
  }
}
