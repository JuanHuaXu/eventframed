import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
const field=s.match(/^\s*err\s+error\s*$/m)?.[0];
assert.ok(field);
one(field,field+`
  PublishedNS int64 \`json:"published_ns,omitempty"\`
  CaptureNS int64 \`json:"capture_ns,omitempty"\`
  WaitNS int64 \`json:"wait_ns,omitempty"\`
  BusyOffer int \`json:"busy_offer"\`
  BusyStart int \`json:"busy_start"\`
  Forced bool \`json:"forced"\``);
const from=s.indexOf('func TestLoadedPinnedAudit(t *testing.T) {');
const to=s.indexOf('func runWave(',from);
assert.ok(from>0&&to>from);
s=s.slice(0,from)+`func TestLoadedPinnedAudit(t *testing.T) {
 for _,arrival:=range []string{"steady","burst"}{
  for _,shape:=range []string{"sparse","dense"}{
   for _,seed:=range []uint64{70571,492377}{
    order:=[]string{"separate","owned","fixed","quiet"}
    if seed==492377 {slices.Reverse(order)}
    for _,arm:=range order{
     t.Run(fmt.Sprintf("%s/%s/%d/%s",arrival,shape,seed,arm),func(t *testing.T){
      runWave(t,arrival,shape,seed,arm)
     })
    }
   }
  }
 }
}

`+s.slice(to);
one('func runWave(t *testing.T, shape string, seed uint64, mode string) {',`func runWave(t *testing.T, arrival,shape string, seed uint64, arm string) {
 mode:="owned"
 if arm=="separate"{mode="separate"}`);
one('db, cols, state := fixture(t, seed)',`db, cols, state := fixture(t, seed)
 seedLSN,e:=db.LatestCommitLSN(ctx)
 if e!=nil{t.Fatal(e)}
 p:=monitor(seedLSN)`);
one('time.Duration(i) * 25 * time.Millisecond','writeOffset(i,arrival)');
one('time.Duration(i)*10*time.Millisecond + time.Millisecond*2','readOffset(i,arrival)');
one('col := i % 2','p.delta(1)\n col := i % 2');
one('writes[i] = result{NS: elapsed, LSN: lsn, err: e}',`pub:=int64(0)
 if e==nil{pub=p.publish(lsn,t0)}
 p.delta(-1)
 writes[i] = result{NS: elapsed, LSN: lsn, err: e, PublishedNS:pub}`);
one('x, e := cols[i%2].Search(ctx,', 'p.delta(1)\n defer p.delta(-1)\n x, e := cols[i%2].Search(ctx,');
one(`start := time.Now()
				lsn, e := db.LatestCommitLSN(ctx)`,`start := time.Now()
    lsn,capture,busy:=p.capture(t0)
    atStart,forced,e:=admit(ctx,p,arm,offer)
    wait:=time.Since(t0).Nanoseconds()-capture`);
one('Measures: m, err: e, witness: got, qs: q}',
    'Measures: m, err: e, witness: got, qs: q, CaptureNS:capture,WaitNS:wait,BusyOffer:busy,BusyStart:atStart,Forced:forced}');
one('if x.err != nil || len(x.witness) != 12 {',`expect:=seedLSN
  for _,w:=range writes{
    if w.PublishedNS>x.CaptureNS{break}
    expect=w.LSN
  }
  if x.LSN!=expect{t.Fatalf("offer-time LSN changed got=%d want=%d",x.LSN,expect)}
  if x.err != nil || len(x.witness) != 12 {`);
one('"mode": mode, "write": writes','"mode": arm, "arrival":arrival, "seed_lsn":seedLSN, "write": writes');
one('PINNED_AUDIT %s','AUDIT_WINDOW %s');
// Match the ranker's float64 multiplication; keep independent ledger and selection.
one('s += math.Pow(float64(y)-float64(q.v[i]), 2)', 'delta:=float64(y)-float64(q.v[i]); s += delta*delta');
writeFileSync(path,s);
