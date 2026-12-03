import assert from 'node:assert/strict';
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const root='internal/store/libravdbstore/';
const imp='"github.com/JuanHuaXu/eventframed/internal/labownership"';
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
  edit(file,one=>one(
    'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-boot","fast-wake-pair-flat-large-asof-phase01-boot","fast-wake-pair-flat-large-asof-phase10-boot","fast-wake-pair-flat-large-asof-phase11-boot"}',
    'order:=[]string{"fast-wake-pair-flat-large-asof-phase00-boot","fast-wake-pair-flat-large-asof-phase00-trace-boot","fast-wake-pair-flat-large-asof-phase11-boot","fast-wake-pair-flat-large-asof-phase11-trace-boot"}'));
  writeFileSync(file,readFileSync(file,'utf8')+`\nif(process.argv[2]==='apply'){
    await import(${JSON.stringify(pathToFileURL(join(process.env.EF_WRITER_OWNER_STUDY,'overlay.mjs')).href)});
  }\n`);
}else{
  mkdirSync('internal/labownership',{recursive:true});
  copyFileSync(join(process.env.EF_WRITER_OWNER_STUDY,'ownership.go.txt'),'internal/labownership/ownership.go');
  edit('cmd/eventframed/research_daemon_contract_test.go',one=>{
    one('if reopen{cmd.Env=append','if strings.Contains(policy,"trace"){cmd.Env=append(cmd.Env,"EF_LAB_WRITER_OWNER=1")}\n if reopen{cmd.Env=append');
    one('wireRecall(p.client,input,&r,profile,o)','wireRecall(p.client,input,&r,profile&&o.Op=="audit",o)');
  });
  edit('internal/labrecall/probe.go',one=>one('Attempts int','Attempts int\n EventWaits [][2]int64'));
  edit(root+'research_foreground_trace.go',one=>one('type ResearchFGSpan struct {',
    'type ResearchFGSpan struct {\n WriterWait [2]int64'));
  edit(root+'store.go',one=>{
    one('"github.com/JuanHuaXu/eventframed/internal/model"',
      '"github.com/JuanHuaXu/eventframed/internal/model"\n '+imp+'\n "github.com/JuanHuaXu/eventframed/internal/labrecall"');
    const search='func (s *Store) Search(ctx context.Context, tenantID string, vector []float32, availableBy time.Time, limit int) ([]store.SearchResult, error) {';
    one(search+'\n\ts.eventMu.RLock()\n\tdefer s.eventMu.RUnlock()',search+`
 meter:=labrecall.Get(ctx)
 var asked int64
 if meter!=nil{asked=labownership.Now()}
 s.eventMu.RLock()
 defer s.eventMu.RUnlock()
 if meter!=nil{meter.EventWaits=append(meter.EventWaits,[2]int64{asked,labownership.Now()})}`);
    one('s.writeMu.RLock()\n if z!=nil{z.Writer=t.Now()}\n\tdefer s.writeMu.RUnlock()',
      'release,witness:=labownership.Receipt(&s.writeMu)\n if z!=nil{z.Writer=t.Now();z.WriterWait=[2]int64{witness.Asked,witness.Acquired}}\n defer release()');
    one('func (s *Store) ResearchNativeCheckpoint(ctx context.Context, enabled bool)(model.Snapshot,error){\n s.writeMu.Lock()\n defer s.writeMu.Unlock()',
      'func (s *Store) ResearchNativeCheckpoint(ctx context.Context, enabled bool)(model.Snapshot,error){\n defer labownership.Lock(&s.writeMu,"write","maintenance")()');
  });
  edit(root+'research_capture_group.go',one=>{
    one('import (','import (\n '+imp);
    one('s.writeMu.Lock()','releaseWriter:=labownership.Lock(&s.writeMu,"write","capture")');
    one('defer s.writeMu.Unlock()','defer releaseWriter()');
    one('s.eventMu.Lock()','defer labownership.Lock(&s.eventMu,"event","capture")()');
    one('defer s.eventMu.Unlock()','');
  });
  edit(root+'research_daemon_delta_oracle.go',one=>{
    one('import (','import (\n '+imp);
    one('FlatAsOf flatAsOfReport','FlatAsOf flatAsOfReport\n Ownership labownership.Report');
    one('proof.FlatAsOf=s.flatAsOfStats.snapshot()','proof.FlatAsOf=s.flatAsOfStats.snapshot()\n proof.Ownership=labownership.Snapshot()');
  });
  // The fixture attaches rotation to the journal authority, not Store.writeMu.
  const fixture=root+'research_daemon_contract.go';
  edit(fixture,one=>{
    one('import (','import (\n '+imp);
    one('if _,e:=s.ResearchRotateAuthority(true,true);e!=nil{return e}',
      'finish:=labownership.Operation("journal","rotation-call")\n _,rotationErr:=s.ResearchRotateAuthority(true,true)\n finish()\n if rotationErr!=nil{return rotationErr}');
  });
}
