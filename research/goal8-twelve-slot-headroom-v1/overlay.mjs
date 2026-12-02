import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,changes){
  let s=readFileSync(dir+file,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique '+file+': '+a);
    s=s.replace(a,b);
  }
  writeFileSync(dir+file,s);
}

edit('scoped_append_credit_lab.go',[
  ['func labPhysicalCap() int {','var labTwelvePhysical = os.Getenv("EF_LAB_TWELVE_PHYSICAL") == "1"\n\nfunc labPhysicalCap() int {\n    if labTwelvePhysical { return 12 }'],
]);
edit('scoped_append_staged_ready_lab.go',[
  ['labPhysicalCap()==8 && !labEarlyCredit','(labPhysicalCap()==8 || labTwelvePhysical) && !labEarlyCredit'],
]);
edit('research_full_backlog_restart_test.go',[
  ['[]string{"control","notify","notify","control"}','[]string{"eight","twelve","twelve","eight"}'],
  ['func(t *testing.T) { labFullBacklogRun(t, 8, arm) }', `func(t *testing.T) {
            n:=8
            if arm=="twelve"{n=12}
            labFullBacklogRun(t,n,arm)
        }`],
  ['\t\tif recovering {\n\t\t\tc.Env', `        c.Env=append(c.Env,"EF_LAB_TWELVE_PHYSICAL=0","EF_LAB_EARLY_CREDIT=0","EF_LAB_CAPTURE_BIND_NOTIFY=0")
        if n==12{c.Env=append(c.Env,"EF_LAB_TWELVE_PHYSICAL=1")}
\t\tif recovering {
\t\t\tc.Env`],
  ['   if arm=="notify"{c.Env=append(c.Env,"EF_LAB_CAPTURE_BIND_NOTIFY=1")}\n',''],
  ['    report:=labStagedMixedTraffic(t,ctx,transport,endAt,root)', '    ctx=context.WithValue(ctx,labTestBacklogKey{},n)\n    report:=labStagedMixedTraffic(t,ctx,transport,endAt,root)'],
  ['\treplacement := command(true)', '\tt.Logf("HEADROOM_KILLED rows=%d",n)\n\treplacement := command(true)'],
  ['\treaped := false\n\tdefer func()', '\treaped := false\n    defer func(){if t.Failed()&&!reaped{failLog(replacementLog)}}()\n\tdefer func()'],
]);
edit('research_placement_degraded_test.go',[
  ['AsOf: cut, RecallK: 16, PackK: 8, TokenBudget: 2000', 'AsOf: cut, RecallK: 16, PackK: 16, TokenBudget: 2000'],
  ['   {"Who calibrated the anemometer?","The weather station technician ran a reference test."},', `   {"Who calibrated the anemometer?","The weather station technician ran a reference test."},
   {"Which lock gates were serviced?","The crew greased the upper lock gates."},
   {"Where did the rowers launch?","The rowing team launched at the public dock."},
   {"When did the walkway reopen?","The park office reopened it after inspection."},
   {"How was the tide record checked?","The harbor survey compared it with a reference gauge."},`],
]);
edit('research_mixed_recovery_test.go',[
  ['type labCaptureWaveKey struct{}', `type labCaptureWaveKey struct{}
type labTestBacklogKey struct{}

func labWaveOffered(ctx context.Context)int{
 if resumed,_:=ctx.Value(labCaptureWaveKey{}).(bool);resumed{return 160}
 return labRecoveryCaptures
}`],
  ['ElapsedUS int64','ElapsedUS, FinishedUS int64'],
  ['out := make(chan labRecoveryWrite, labRecoveryCaptures)\n\tfor i:=0;i<labRecoveryCaptures;i++{', 'n:=labWaveOffered(ctx)\n    out := make(chan labRecoveryWrite, n)\n\tfor i:=0;i<n;i++{'],
  ['defer func(){s.ElapsedUS=time.Since(due).Microseconds();out<-s}()', `defer func(){
                finish:=time.Now()
                s.ElapsedUS=finish.Sub(due).Microseconds()
                s.FinishedUS=finish.Sub(start).Microseconds()
                out<-s
            }()`],
  ['fmt.Errorf("unexpected duplicate response for %s: status %d, %v",id,code,err)', 'fmt.Errorf("unexpected duplicate response for %s: status %d, %v, response %q",id,code,err,raw)'],
]);
edit('research_staged_mixed_traffic_test.go',[
  ['if err = json.Unmarshal(raw, &expected); err != nil || len(expected) != 8 {', 'n,ok:=ctx.Value(labTestBacklogKey{}).(int)\n    if err = json.Unmarshal(raw, &expected); err != nil || !ok || len(expected) != n {'],
  ['Capture: make([]labRecoveryWrite, labRecoveryCaptures)', 'Capture: make([]labRecoveryWrite, labWaveOffered(ctx))'],
  ['for range labRecoveryCaptures {','for range labWaveOffered(ctx) {'],
  ['result.Retired, result.Replayed, err = labRecoveryVerifyWrites(ctx, wire, db, result.Capture)\n\tif err != nil {\n\t\tt.Fatal(err)', `result.Retired, result.Replayed, err = labRecoveryVerifyWrites(ctx, wire, db, result.Capture)
    if err != nil {
        raw,marshalErr:=json.Marshal(result)
        if marshalErr!=nil{t.Fatal(marshalErr)}
        t.Logf("HEADROOM_REPLAY_FAILURE %s",raw)
        t.Fatal(err)`],
]);
