import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('type fixture struct {',`type fixture struct {
 cfg libravdbstore.Config
 close func()error`);
one(`t.Cleanup(func() {
		if e := db.Close(); e != nil {
			t.Error(e)
		}
	})`,`closed:=false
 closeStore:=func()error{
  if closed{return nil}
  closed=true
  return db.Close()
 }
 t.Cleanup(func(){if err:=closeStore();err!=nil{t.Error(err)}})`);
one('f := fixture{db: db, base: base}','f := fixture{db: db, base: base,cfg:cfg,close:closeStore}');
one('type observation struct {',`type observation struct {
 Trace *libravdbstore.ResearchFGTrace \`json:"trace,omitempty"\`
 journalID string
 expected time.Time`);
const from=s.indexOf('func TestHandlerAuditTrace(t *testing.T) {');
const to=s.indexOf('func wave(',from);
assert.ok(from>0&&to>from);
s=s.slice(0,from)+`func TestHandlerAuditTrace(t *testing.T) {
 for _,arrival:=range []string{"steady","burst"}{
  for _,seed:=range []int{71237,329147}{
   order:=[]int{4,8,12}
   if seed==329147{slices.Reverse(order)}
   for _,width:=range order{
    t.Run(fmt.Sprintf("%s/%d/%d",arrival,seed,width),func(t *testing.T){wave(t,arrival,seed,width)})
   }
  }
 }
}

`+s.slice(to);
one('func wave(t *testing.T, arrival,jobs string, seed int, mode string) {',`func wave(t *testing.T, arrival string, seed,width int) {
 const jobs="cluster"
 const mode="ready"`);
one('dispatch(recs, 4, 32,','dispatch(recs, width, 32,');
one('request := func(path string, input any) *httptest.ResponseRecorder {','request := func(path string, input any,r *observation) *httptest.ResponseRecorder {');
one('req := httptest.NewRequestWithContext(ctx, "POST", path, bytes.NewReader(raw))',`
 r.Trace=&libravdbstore.ResearchFGTrace{Now:clock}
 requestCtx:=libravdbstore.WithResearchFGTrace(ctx,r.Trace)
 req := httptest.NewRequestWithContext(requestCtx, "POST", path, bytes.NewReader(raw))`);
one('ObservedAt: a.Add(-time.Second), AvailableAt: a}})','ObservedAt: a.Add(-time.Second), AvailableAt: a}},r)');
one('AsOf: asOf, RecallK: 12, PackK: 4, TokenBudget: 240})','AsOf: asOf, RecallK: 12, PackK: 4, TokenBudget: 240},r)');
one('for _, x := range p.Candidates {',`if !p.BayesianShadow.JournalDurable||p.BayesianShadow.JournalID==""{
   r.Status=500;return
  }
  r.journalID=p.BayesianShadow.JournalID
  r.expected=asOf
  for _, x := range p.Candidates {`);
one('buf, e := json.Marshal(map[string]any{',`
 if err:=f.close();err!=nil{t.Fatal(err)}
 reopen,err:=libravdbstore.Open(f.cfg)
 if err!=nil{t.Fatal(err)}
 defer reopen.Close()
 durable:=map[string]int{"capture":0,"recall":0}
 for i,r:=range caps{
  if r.Status!=200{continue}
  got,e:=reopen.GetEvents(ctx,tenants[i%2],[]string{r.id},f.base.Add(24*time.Hour))
  if e!=nil||len(got)!=1||got[0].ID!=r.id||got[0].TenantID!=tenants[i%2]{t.Fatalf("Capture not recovered: %v",e)}
  durable["capture"]++
 }
 for i,r:=range recs{
  if r.Status!=200{continue}
  got,e:=reopen.GetBayesianJournal(ctx,tenants[i%2],r.journalID)
  if e!=nil||got.ID!=r.journalID||got.TenantID!=tenants[i%2]||got.SessionID!=fmt.Sprintf("read-%d",i)||!got.AsOf.Equal(r.expected)||!got.Report.JournalDurable{
   t.Fatalf("Recall journal not recovered: %v",e)
  }
  durable["recall"]++
 }
 buf, e := json.Marshal(map[string]any{"width":width,"durable":durable,`);
one('READY_PINS %s','HANDLER_WIDTH %s');
writeFileSync(path,s);
