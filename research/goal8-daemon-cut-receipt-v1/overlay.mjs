import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here=process.env.EF_CUT_RECEIPT_STUDY;
const store='internal/store/libravdbstore/';
function edit(file,patch){
  let source=readFileSync(file,'utf8');
  patch((a,b)=>{
    assert.equal(source.split(a).length,2,`${file}: ${a}`);
    source=source.replace(a,()=>b);
  });
  writeFileSync(file,source);
}
function section(file,a,b,patch){
  const source=readFileSync(file,'utf8');
  const start=source.indexOf(a),end=source.indexOf(b,start+a.length);
  assert.ok(start>=0&&end>start,`bad section: ${a}`);
  let body=source.slice(start,end);
  patch((from,to)=>{
    assert.equal(body.split(from).length,2,`${a}: ${from}`);
    body=body.replace(from,()=>to);
  });
  writeFileSync(file,source.slice(0,start)+body+source.slice(end));
}
if(process.argv[2]!=='apply'){
  const base=process.argv[2],file=join(base,'overlay.mjs');
  writeFileSync(file,readFileSync(file,'utf8')+`
if(process.argv[2]==='apply')await import(${JSON.stringify(pathToFileURL(join(here,'overlay.mjs')).href)});
`);
  edit(join(base,'run.sh'),one=>one('node "$study/score.mjs" "$out" > "$out/summary.json"',''));
}else{
  copyFileSync(join(here,'cut.go.txt'),store+'research_cut_receipt.go');
  edit(store+'store.go',one=>one('type Store struct {','type Store struct {\n cutReceipt cutReceiptState'));
  const mutation='\ts.writeMu.Lock()\n\tdefer s.writeMu.Unlock()';
  for(const [name,next] of [
    ['PutComposition','BindBayesianPolicy'],['BindBayesianPolicy','Search'],
    ['PublishSelectionCertificate','GetSelectionCertificate'],['PublishOmittedInfluenceCertificate','GetOmittedInfluenceCertificate'],
    ['PublishAntiPigeonCertificate','GetAntiPigeonCertificate'],['ApplyBayesianOutcome','antiPigeonGroup'],
    ['PutAgencyProposal','ClaimAgencyProposals'],['ClaimAgencyProposals','ResolveAgencyProposal'],
    ['ResolveAgencyProposal','persistAgencyResolution'],['PublishPredictiveSnap','RollbackPredictiveSnap'],
    ['RollbackPredictiveSnap','agencyDeletionUpdates'],['Delete','DeleteComposition'],
    ['DeleteComposition','GetCompositionTombstone'],['DeleteBefore','Backup'],['Compact','Close']
  ]){
    section(store+'store.go',`func (s *Store) ${name}(`,`func (s *Store) ${next}(`,one=>{
      // Section contains the mutation and any intervening top-level helpers.
      one(mutation,mutation+'\n defer s.researchCutMutation(false)()');
    });
  }
  section(store+'store.go','func (s *Store) Put(','func (s *Store) PutComposition(',one=>{
    const release='defer s.writeMu.Unlock()';
    one(release,release+'\n defer s.researchCutMutation(event.TenantID==cutReceiptTenant&&event.AvailableAt.After(cutReceiptTime))()');
    one('s.researchAdvanceCapturePair()','s.researchAdvanceCapturePair()\n s.researchAdvanceCutReceipt()');
    const err='\tif err != nil {\n\t\t// Resolve';
    one(err,'\tif err != nil {\n if cutReceiptEnabled{s.cutReceipt.markUnverified()}\n\t\t// Resolve');
  });
  edit(store+'research_capture_group.go',one=>{
    const release='defer s.writeMu.Unlock()';
    one(release,release+`\n futureOnly:=len(batch)>0
 for _,job:=range batch{if job.tenant!=cutReceiptTenant||!job.at.After(cutReceiptTime){futureOnly=false;break}}
 defer s.researchCutMutation(futureOnly)()`);
    one('s.researchAdvanceCapturePair()','s.researchAdvanceCapturePair()\n s.researchAdvanceCutReceipt()');
    one('if fixedReadEnabled&&uncertain!=nil{s.fixedRead.clear()}','if fixedReadEnabled&&uncertain!=nil{s.fixedRead.clear()}\n if cutReceiptEnabled&&uncertain!=nil{s.cutReceipt.markUnverified()}');
  });
  edit(store+'research_daemon_contract.go',one=>{
    const backup='func (s *Store) researchDaemonBackup(ctx context.Context,destination string)error{';
    one(backup,backup+'\n if cutReceiptEnabled{return errors.New("cut receipt lab does not qualify paired archive publication")}');
  });
  edit(store+'research_fixed_read.go',one=>one('f.view=v\n f.builds.Add(1)','f.view=v\n s.researchArmCutReceipt(tenant,cut)\n f.builds.Add(1)'));
  section(store+'store.go','func (s *Store) putBayesianJournalOnce(','func journalStripe(',one=>{
    one('s.writeMu.RLock()\n if z!=nil{z.Writer=t.Now()}\n\tdefer s.writeMu.RUnlock()',`var cutAuthorized bool
 if cutReceiptEnabled&&s.gen!=nil{
  if entry.TenantID==cutReceiptTenant&&entry.AsOf.Equal(cutReceiptTime)&&s.cutReceipt.unverified.Load(){return store.ErrStaleSnapshot}
  if release,ok:=s.cutReceipt.acquire(entry);ok{defer release();cutAuthorized=true}
 }
 if !cutAuthorized{s.writeMu.RLock();defer s.writeMu.RUnlock()}
 if z!=nil{z.Writer=t.Now()}`);
    one('if !store.JournalSnapshotCompatible(entry.Snapshot, s.snapshot, entry.AsOf, s.ingestMotion) {',
      'if !cutAuthorized&&!store.JournalSnapshotCompatible(entry.Snapshot, s.snapshot, entry.AsOf, s.ingestMotion) {');
    one('err:=s.gen.PutMeasured(recordID,encoded,w)','err:=s.gen.PutMeasured(recordID,encoded,w)\n  if cutAuthorized&&err==nil{s.cutReceipt.durable.Add(1)}');
    one('return store.ErrJournalConflict\n\t\t}\n\t\treturn nil','return store.ErrJournalConflict\n\t\t}\n if cutAuthorized{s.cutReceipt.durable.Add(1)}\n\t\treturn nil');
  });
  edit(store+'research_daemon_delta_oracle.go',one=>{
    one('FixedExact int','FixedExact int\n CutReceipt cutReceiptReport');
    one('proof.FixedRead=s.fixedRead.report()','proof.FixedRead=s.fixedRead.report()\n proof.CutReceipt=s.cutReceipt.report()');
  });
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('[]int{60421837,90270184}','[]int{39140359,83374757}');
    const before='order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot"}';
    one(before,'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase00-checkpoint-reserve-fixed-cut-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-boot","fast-wake-pair-flat-large-asof-phase11-checkpoint-reserve-fixed-cut-boot"}');
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"fixed-cut"){cmd.Env=append(cmd.Env,"EF_LAB_CUT_RECEIPT=1")}\n if reopen{cmd.Env=append');
  });
  if(process.env.EF_CUT_RECEIPT_CONTROL_LOG){
    const cache=process.env.EF_CUT_RECEIPT_CONTROL_CACHE;
    assert.ok(cache?.startsWith('/tmp/ef-daemon-cut-receipt.'),'expected disposable Go cache');
    const env={...process.env,GOCACHE:cache,GOPROXY:'off',GOSUMDB:'off',GOTOOLCHAIN:'local',GOTELEMETRY:'off',GOWORK:'off',GOMAXPROCS:'4'};
    const run=(exe,args)=>spawnSync(exe,args,{encoding:'utf8',env});
    const replace=run('go',['mod','edit','-replace=github.com/xDarkicex/libravdb=./libra','-replace=modernc.org/sqlite=./sqlite','-replace=modernc.org/libc=./libc']);
    assert.equal(replace.status,0,replace.stderr);
    copyFileSync(join(process.env.pairStudy,'pair.go.txt'),store+'research_daemon_graph_pair.go');
    copyFileSync(join(here,'cut_test.go.txt'),store+'research_cut_receipt_test.go');
    const fmt=run('gofmt',['-w','internal/journalgen','internal/store/libravdbstore']);
    assert.equal(fmt.status,0,fmt.stderr);
    const result=run('go',['test','-mod=readonly','-race','-count=1','-v','-run','^TestResearchCutReceipt$','./internal/store/libravdbstore']);
    writeFileSync(process.env.EF_CUT_RECEIPT_CONTROL_LOG,(result.stdout??'')+(result.stderr??''));
    if(result.error)throw result.error;
    process.exit(result.status===0?73:1);
  }
}
