import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  const one=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);};
  const between=(a,b,repl)=>{
    const start=s.indexOf(a),end=s.indexOf(b,start);
    assert.ok(start>=0&&end>start,a);
    s=s.slice(0,start)+repl+s.slice(end);
  };
  fn(one,between);writeFileSync(f,s);
}
const [store,cut,control,handler]=process.argv.slice(2);
edit(store,(one,between)=>{
  one('\n\t"path/filepath"','');
  between('func (s *Store) ResearchClonePairWait(', 'func (s *Store) researchClonePairFiles(', `
func (s *Store) ResearchClonePairWait(ctx context.Context,out string,beforeSeal func()error) (time.Duration,error) {
 return s.ResearchClonePairProfile(ctx,out,beforeSeal,0,false,nil)
}

`);
});
edit(cut,one=>one('_,e=s.ResearchClonePair(context.Background(),out)',
  '_,e=s.ResearchClonePairProfile(context.Background(),out,nil,8*time.Millisecond,false,nil)'));
edit(control,one=>{
  one('"testing"','"testing"\n"slices"\n"time"');
  one('late := pairPut(t, s, "after")',`
 diagnostic:=filepath.Join(root,"diagnostic")
 var measured []string
 _,diagErr:=s.ResearchClonePairProfile(ctx,diagnostic,nil,0,true,func(label string,start,end time.Time){
  if end.Before(start){t.Fatal("phase clock ran backwards")}
  measured=append(measured,label)
 })
 if !errors.Is(diagErr,ErrResearchDiagnosticOnly)||!slices.Equal(measured,[]string{"clone","sync-corpus","sync-sidecar","hash-corpus","hash-sidecar"}){
  t.Fatalf("unexpected diagnostic %+v %v",measured,diagErr)
 }
 if _,err:=os.Stat(filepath.Join(diagnostic,pairManifest));!errors.Is(err,os.ErrNotExist){
  t.Fatalf("diagnostic published: %v",err)
 }
 late := pairPut(t, s, "after")`);
});
edit(handler,(one,between)=>{
  one('669241,905417','612289,873991');
  one('seed==905417','seed==873991');
  one('"none","timer","quiet","fallback"','"none","timer","stagger","diagnostic"');
  one(' type attempt struct {',`
 type span struct{
  Name string \`json:"name"\`
  Start int64 \`json:"start"\`
  End int64 \`json:"end"\`
 }
 type attempt struct {
  Phases []span \`json:"phases"\``);
  one('held,err:=f.db.ResearchClonePairWait(ctx,b.bundle,func()error{',`
     gap:=time.Duration(0)
     if backupMode=="stagger"{gap=8*time.Millisecond}
     held,err:=f.db.ResearchClonePairProfile(ctx,b.bundle,func()error{`);
  between('      switch backupMode{','      if err!=nil{return err}\n      if err=budget.Err()',`
      err=waitSealTimer(budget,at.Add(65*time.Millisecond))
`);
  one('     })\n     b.Held=int64(held)',`
     },gap,backupMode=="diagnostic",func(label string,start,end time.Time){
      b.Phases=append(b.Phases,span{label,start.Sub(origin).Nanoseconds(),end.Sub(origin).Nanoseconds()})
     })
     b.Held=int64(held)`);
  one('case err==nil: b.Status="sealed"','case err==nil: b.Status="sealed"\n     case errors.Is(err,libravdbstore.ErrResearchDiagnosticOnly): b.Status="diagnostic"');
  one('if b.Status=="expired"||b.Status=="oversize"{\n      if err=removeUnsealed',
    'if b.Status=="expired"||b.Status=="oversize"||b.Status=="diagnostic"{\n      if err=removeUnsealed');
  one('if b.Status=="expired"||b.Status=="oversize"{\n   if _,err:=os.Lstat',
    'if b.Status=="expired"||b.Status=="oversize"||b.Status=="diagnostic"{\n   if _,err:=os.Lstat');
  one('REPEATED_SEALS %s','SEAL_PHASES %s');
});
