import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';

function edit(file,f){
  let s=readFileSync(file,'utf8');
  f((a,b)=>{
    assert.equal(s.split(a).length,2,file+': '+a);
    s=s.replace(a,()=>b);
  });
  writeFileSync(file,s);
}
if(process.argv[2]==='prepare'){
  edit(process.argv[3],one=>{
    const a=String.raw`node "$slotStudy/overlay.mjs" apply\n`;
    one(a,a+String.raw`node "$traceStudy/overlay.mjs" apply\n`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  const root='internal/store/libravdbstore/';
  const trace=readdirSync(root).filter(f=>f.endsWith('.go')&&readFileSync(root+f,'utf8').includes('type ResearchFGSpan struct {'));
  assert.equal(trace.length,1);
  edit(root+trace[0],one=>one('type ResearchFGSpan struct {',`type ResearchFGSpan struct {
 SlotEnd int64 \`json:"slot_end,omitempty"\`
 LookupEnd int64 \`json:"lookup_end,omitempty"\``));
  edit(root+'store.go',one=>{
    const permit='releaseSlot, admissionErr:=s.researchJournalSlots.enter(ctx)';
    one(permit,permit+'\n if z!=nil{z.SlotEnd=t.Now()}');
    const lookup='current, err := s.researchBatchJournalBody(ctx, recordID)';
    one(lookup,lookup+'\n if z!=nil{z.LookupEnd=t.Now()}');
  });
  edit('internal/api/server.go',one=>{
    one('Journals []*libravdbstore.ResearchFGSpan}{probe,trace.Journals}',
      'Journals []*libravdbstore.ResearchFGSpan;Waits []libravdbstore.ResearchFGWait}{probe,trace.Journals,trace.Waits}');
  });
  edit('cmd/eventframed/research_recall_probe_test.go',one=>{
    one('Journals []*libravdbstore.ResearchFGSpan','Journals []*libravdbstore.ResearchFGSpan\n Waits []libravdbstore.ResearchFGWait');
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('order:=[]string{"fast-off","fast-off-slots","fast-wake","fast-wake-slots"}',
      'order:=[]string{"fast-off-slots","fast-wake-slots","fast-off-slots-trace","fast-wake-slots-trace"}');
  });
}
