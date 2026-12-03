import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file=process.argv[2];
let s=readFileSync(file,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
const h='func setup(t *testing.T, ctx context.Context, seed int) fixture {';
one(h,`${h}
 return setupJournal(t,ctx,seed,"native")
}
func setupJournal(t *testing.T, ctx context.Context, seed int, journal string) fixture {`);
one('db, e := libravdbstore.Open(cfg)',`
 if journal=="delete"{cfg.LabJournalMode="create"}else if journal=="wal"{cfg.LabJournalMode="create-wal"}
 db, e := libravdbstore.Open(cfg)`);
const from=s.indexOf('func TestHandlerAuditTrace(t *testing.T) {');
const to=s.indexOf('func wave(',from);
assert.ok(from>0&&to>from);
s=s.slice(0,from)+`func TestHandlerAuditTrace(t *testing.T) {
 for _,arrival:=range []string{"steady","burst"}{
  for _,seed:=range []int{26839,519167}{
   order:=[]string{"native","delete","wal"}
   if seed==519167{slices.Reverse(order)}
   for _,journal:=range order{
    t.Run(fmt.Sprintf("%s/%d/%s",arrival,seed,journal),func(t *testing.T){wave(t,arrival,seed,journal)})
   }
  }
 }
}

`+s.slice(to);
one('func wave(t *testing.T, arrival string, seed,width int) {','func wave(t *testing.T, arrival string, seed int,journal string) {\n const width=4');
one('f := setup(t, ctx, seed)','f := setupJournal(t, ctx, seed,journal)');
one('reopen,err:=libravdbstore.Open(f.cfg)',`
 if journal=="delete"{f.cfg.LabJournalMode="open"}else if journal=="wal"{f.cfg.LabJournalMode="open-wal"}
 reopen,err:=libravdbstore.Open(f.cfg)`);
one('map[string]any{"width":width,"durable":durable,','map[string]any{"journal":journal,"width":width,"durable":durable,');
one('HANDLER_WIDTH %s','SIDECAR_RECALL %s');
writeFileSync(file,s);
