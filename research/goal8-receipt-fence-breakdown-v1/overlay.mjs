import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,fn){
  let s=readFileSync(path,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(path,s);
}
const [mode,...paths]=process.argv.slice(2);
if(mode==='prepare'){
  edit(paths[0],one=>one('gofmt -w internal/journalgen sqlite/research_sync_darwin.go libc/research_sync_darwin.go',
    `node "$phases/overlay.mjs" apply "$st/store.go" "$st/research_foreground_trace.go" "$st/research_fences_darwin.go" internal/handleraudit/handler_test.go "$st/research_initial_darwin_test.go"
gofmt -w internal/journalgen sqlite/research_sync_darwin.go sqlite/conn.go libc/research_sync_darwin.go`));
  process.exit(0);
}
assert.equal(mode,'apply');
const [store,trace,fences,handler,test]=paths;
edit('libc/research_sync_darwin.go',one=>{
  one('type ResearchSyncStats struct {',`type ResearchSyncStats struct {
 DriverNS int64 \`json:"driver_ns"\`
 PrepareNS int64 \`json:"prepare_ns"\`
 StatementNS int64 \`json:"statement_ns"\`
 FinalizeNS int64 \`json:"finalize_ns"\`
 StepNS int64 \`json:"step_ns"\``);
  one('func researchObservedSync',`func ResearchPhaseTrace(t *TLS)*ResearchSyncStats{return researchObservedSync(t)}
func researchObservedSync`);
});
edit('sqlite/conn.go',one=>{
  one('func (c *conn) exec(ctx context.Context, query string, args []driver.NamedValue) (r driver.Result, err error) {\n\ts, err := c.prepare(ctx, query)',`
func (c *conn) exec(ctx context.Context, query string, args []driver.NamedValue) (r driver.Result, err error) {
 var p *libc.ResearchSyncStats
 if ctx!=nil{p,_=ctx.Value(researchSyncKey{}).(*libc.ResearchSyncStats)}
 var before time.Time
 if p!=nil{before=time.Now();started:=before;defer func(){p.DriverNS=time.Since(started).Nanoseconds()}()}
 s, err := c.prepare(ctx, query)
 if p!=nil{p.PrepareNS=time.Since(before).Nanoseconds()}`);
  one(`if err2 := s.Close(); err2 != nil && err == nil {
\t\t\terr = err2
\t\t}
\t}()

\treturn s.(*stmt).exec(ctx, args)`,`if p!=nil{started:=time.Now();defer func(){p.FinalizeNS=time.Since(started).Nanoseconds()}()}
  if err2 := s.Close(); err2 != nil && err == nil {
   err = err2
  }
 }()
 if p!=nil{started:=time.Now();defer func(){p.StatementNS=time.Since(started).Nanoseconds()}()}
 return s.(*stmt).exec(ctx,args)`);
  one('func (c *conn) step(pstmt uintptr) (int, error) {',`func (c *conn) step(pstmt uintptr) (int, error) {
 if p:=libc.ResearchPhaseTrace(c.tls);p!=nil{started:=time.Now();defer func(){p.StepNS+=time.Since(started).Nanoseconds()}()}`);
});
edit(trace,one=>one('type ResearchFGSpan struct {','type ResearchFGSpan struct {\n GateEnd int64 `json:"gate_end,omitempty"`'));
edit(store,one=>{
  one('if z!=nil{z.Writer=t.Now()}\n\tdefer s.writeMu.Unlock()',`if z!=nil{z.Writer=t.Now()}
 defer func(){if z!=nil{z.GateEnd=t.Now()};s.writeMu.Unlock()}()`);
  one('if z!=nil{z.Writer=t.Now()}\n\tdefer s.writeMu.RUnlock()',`if z!=nil{z.Writer=t.Now()}
 defer func(){if z!=nil{z.GateEnd=t.Now()};s.writeMu.RUnlock()}()`);
});
edit(fences,one=>{
  one('type ResearchPairFence struct{',`type researchFenceOriginKey struct{}
func WithResearchFenceOrigin(ctx context.Context,origin time.Time)context.Context{
 return context.WithValue(ctx,researchFenceOriginKey{},origin)
}
type ResearchPairFence struct{
 OuterStartNS int64 \`json:"outer_start_ns,omitempty"\``);
  one('trace.OuterHoldNS=time.Since(owned).Nanoseconds()',`trace.OuterHoldNS=time.Since(owned).Nanoseconds()
   if origin,ok:=ctx.Value(researchFenceOriginKey{}).(time.Time);ok{trace.OuterStartNS=owned.Sub(origin).Nanoseconds()}`);
});
edit(handler,one=>one('f.db.ResearchGenerationPairFences(budget,admission,',
  'f.db.ResearchGenerationPairFences(libravdbstore.WithResearchFenceOrigin(budget,origin),admission,'));
edit(test,one=>one('trace.Journals[1].Sync.FsyncCalls+trace.Journals[1].Sync.FullSyncCalls==0{',`
  trace.Journals[1].Sync.FsyncCalls+trace.Journals[1].Sync.FullSyncCalls==0||
  trace.Journals[1].GateEnd<trace.Journals[1].InsertEnd||
  trace.Journals[1].Sync.StepNS<trace.Journals[1].Sync.FsyncNS||
  trace.Journals[1].Sync.StepNS<=0||trace.Journals[1].Sync.PrepareNS<=0{`));
