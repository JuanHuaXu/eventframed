import assert from 'node:assert/strict';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

function edit(file,apply){
  let source=readFileSync(file,'utf8');
  apply((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}
if(process.argv[2]!=='apply'){
  const file=process.argv[2];
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_CAPTURE_HOLD_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  copyFileSync(join(process.env.EF_CAPTURE_HOLD_STUDY,'phases.go.txt'),'internal/labownership/capture_phases.go');
  edit('internal/store/libravdbstore/research_capture_group.go',one=>{
    const begin='releaseWriter:=labownership.Lock(&s.writeMu,"write","capture")';
    one(begin,`phase:=labownership.NewCapturePhase(len(batch))
 if phase!=nil{defer phase.Save()}
 `+begin);
    const clock='if labboot.Active(){ctx=libra.ResearchCaptureContext(ctx,labboot.Mark)}';
    one(clock,`if phase!=nil{
  phase.Mark("capture_store_locked")
  boot:=labboot.Active()
  ctx=libra.ResearchCaptureContext(ctx,func(name string){phase.Mark(name);if boot{labboot.Mark(name)}})
 }else `+clock);
    one('var groupErr, uncertain error','if phase!=nil{phase.New=newCount}\n var groupErr, uncertain error');
    for(const name of ['group_tx_begin','group_tx_end','group_publish']){
      const mark='labboot.Mark("'+name+'")';
      one(mark,mark+'\n if phase!=nil{phase.Mark("'+name+'")}');
    }
  });
  edit('internal/store/libravdbstore/research_daemon_delta_oracle.go',one=>{
    one('Ownership labownership.Report','Ownership labownership.Report\n CapturePhases labownership.CapturePhaseReport');
    one('proof.Ownership=labownership.Snapshot()','proof.Ownership=labownership.Snapshot()\n proof.CapturePhases=labownership.PhaseSnapshot()');
  });
}
