import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';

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
    const a=String.raw`node "$pairStudy/overlay.mjs" apply\n`;
    one(a,a+String.raw`node "$slotStudy/overlay.mjs" apply\ncp "$slotStudy/slots.go.txt" "$st/research_daemon_journal_slots.go"\ncp "$slotStudy/slots_test.go.txt" "$st/research_daemon_journal_slots_test.go"\n`);
    const end=String.raw`> "$out/graph-controls.txt"');`;
    one(end,String.raw`> "$out/graph-controls.txt"\ngo test -mod=readonly -race -count=1 -v -run "^TestResearchDaemonJournalSlots$" ./internal/store/libravdbstore > "$out/slot-controls.txt"');`);
  });
}else{
  assert.equal(process.argv[2],'apply');
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('if strings.Contains(policy,"pair"){cmd.Env=append(cmd.Env,"EF_LAB_GRAPH_PAIR=1")}',
      `cmd.Env=append(cmd.Env,"EF_LAB_GRAPH_PAIR=1")
 if strings.Contains(policy,"slots"){cmd.Env=append(cmd.Env,"EF_LAB_JOURNAL_SLOTS=1")}`);
    one('order:=[]string{"fast-off","fast-off-pair","fast-wake","fast-wake-pair"}',
      'order:=[]string{"fast-off","fast-off-slots","fast-wake","fast-wake-slots"}');
  });
  edit('cmd/eventframed/main.go',one=>{
    const a='defer runtime.Close()';
    one(a,a+`
 if os.Getenv("EF_LAB_JOURNAL_SLOTS")=="1"{eventStore.ResearchEnableDaemonJournalSlots()}`);
  });
  edit('internal/store/libravdbstore/store.go',one=>{
    one('researchGraphState researchGraphPairState','researchGraphState researchGraphPairState\n researchJournalSlots researchDaemonJournalSlots');
    const a='recordID := bayesianJournalRecordID(entry.TenantID, entry.ID)\n\tstripe :=';
    one(a,`releaseSlot, admissionErr:=s.researchJournalSlots.enter(ctx)
 if admissionErr!=nil{return admissionErr}
 defer releaseSlot()
 `+a);
  });
  edit('internal/model/background_fuzz.go',one=>one('LabGraphHits uint64','LabGraphHits uint64\n LabJournalAcquired,LabJournalPeak uint64'));
  edit('internal/service/background_fuzz.go',one=>{
    const a='status.LabGraphHits=witness.ResearchDaemonGraphHits()\n }';
    one(a,a+`
 if source,ok:=s.store.(interface{ResearchDaemonJournalSlotStats()(uint64,uint64)});ok{
  status.LabJournalAcquired,status.LabJournalPeak=source.ResearchDaemonJournalSlotStats()
 }`);
  });
}
