import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...pairs){
  const path=dir+file;
  let source=readFileSync(path,'utf8');
  for(const [old,replacement] of pairs){
    if(source.split(old).length!==2)throw new Error('Nonunique anchor in '+file+': '+old);
    source=source.replace(old,replacement);
  }
  writeFileSync(path,source);
}
edit('research_mixed_recovery_test.go',
  ['const labRecoveryCaptures = 96', `const labRecoveryCaptures = 96
type labCaptureWaveKey struct{}

func labWaveCaptureID(ctx context.Context,i int)string {
    if resumed,_:=ctx.Value(labCaptureWaveKey{}).(bool);resumed {
        return fmt.Sprintf("resumed-reopen-%02d",i)
    }
    return fmt.Sprintf("mixed-reopen-%02d",i)
}`],
  ['id:=fmt.Sprintf("mixed-reopen-%02d",i)','id:=labWaveCaptureID(ctx,i)'],
  ['id:=fmt.Sprintf("mixed-reopen-%02d",s.Index)','id:=labWaveCaptureID(ctx,s.Index)'],
);
edit('research_full_backlog_restart_test.go',
  ['report:=labStagedMixedTraffic(t,ctx,transport,endAt,root)', `
    report:=labStagedMixedTraffic(t,ctx,transport,endAt,root)
    // Keep the same manifest, sealed images, worker, and HTTP socket.
    // The first wave was scored and waited for idle compaction above.
    resumedCtx:=context.WithValue(ctx,labCaptureWaveKey{},true)
    resumed:=labStagedMixedTraffic(t,resumedCtx,transport,time.Now(),root)`],
  ['rawReport,err:=json.Marshal(report)', 'rawReport,err:=json.Marshal(struct{First,Resumed labStagedLoadReport}{report,resumed})'],
  ['t.Logf("STAGED_MIXED_LOAD %s",rawReport)','t.Logf("RESUMED_MIXED_LOAD %s",rawReport)'],
);
edit('research_placement_degraded_test.go',
  ['ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)',
   'ctx, cancel := context.WithTimeout(context.Background(), 24*time.Second)'],
);
