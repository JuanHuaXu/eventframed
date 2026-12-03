import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [mode,file,main]=process.argv.slice(2);
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)});
  writeFileSync(f,s);
}
if(mode==='driver'){
  edit(file,one=>{
    one('test "$(rg -c \'^SERIAL_TIMED_RESTART \' "$out/ordinary.txt")" -eq 32\n  test "$(rg -c \'^SERIAL_TIMED_RESTART \' "$out/race.txt")" -eq 4',
      'test "$(rg -c \'^DAEMON_WAVE \' "$out/contract.txt")" -eq 6');
  });
}else{
  assert.equal(mode,'apply');
  edit(file,one=>{
    one('type Store struct {','type Store struct {\n researchDaemon *researchDaemonState');
    one('func (s *Store) Backup(ctx context.Context, destination string) error {','func (s *Store) Backup(ctx context.Context, destination string) error {\n if s.researchDaemon!=nil{return s.researchDaemonBackup(ctx,destination)}');
    one('func (s *Store) Compact(ctx context.Context) error {','func (s *Store) Compact(ctx context.Context) error {\n if s.researchDaemon!=nil{return s.researchDaemonRotate(ctx)}');
    one('func (s *Store) Close() error {','func (s *Store) Close() error {\n if s.researchDaemon!=nil{s.researchDaemonClose()}');
  });
  edit(main,one=>{
    one('\tif settings.MigrateV1 {',`
 labRoot:=os.Getenv("EF_DAEMON_FIXTURE_ROOT")
 labPolicy:=os.Getenv("EF_DAEMON_FIXTURE_POLICY")
 if labRoot==""||!libravdbstore.ResearchDaemonFixturePath(labRoot,settings.DatabasePath,settings.RankDeltaSQLitePath,settings.Listen)||
  settings.AgencyEnabled||settings.Embedder!="hash"||settings.LibraVDBContractEndpoint!=""||
  settings.MigrateV1||settings.MigrateEventFrameCorpus||settings.ReindexEventFrameContract{
  return errors.New("isolated daemon fixture requires a private root and local settings")
 }
 storeConfig.LabJournalMode="generation-create"
 if os.Getenv("EF_DAEMON_FIXTURE_REOPEN")=="1"{storeConfig.LabJournalMode="generation-open"}
 if settings.MigrateV1 {`);
    one('\tif settings.ReindexEventFrameContract {',`
 if os.Getenv("EF_DAEMON_FIXTURE_VERIFY")=="1"{
  defer eventStore.Close()
  return eventStore.ResearchDaemonVerify(context.Background(),labRoot,os.Stdout)
 }
 if err:=eventStore.ResearchEnableDaemonFixture(labRoot,labPolicy);err!=nil{
  _=eventStore.Close()
  return err
 }
 if settings.ReindexEventFrameContract {`);
  });
}
