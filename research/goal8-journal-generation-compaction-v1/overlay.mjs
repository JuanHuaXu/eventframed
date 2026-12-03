import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,fn){
  let s=readFileSync(f,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(f,s);
}
const [mode,file,aux,proof]=process.argv.slice(2);
if(mode==='entry'){
  edit(file,one=>one('sh "$scratch/$base/run.sh" "$out" "$repo"',`node "$compact/overlay.mjs" prepare "$scratch/$base/overlay.mjs" "$scratch/$base/run.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"`));
}else if(mode==='prepare'){
  edit(file,one=>{
    const a='node "$direct/overlay.mjs" apply internal/handleraudit/handler_test.go internal/journalgen/journal.go';
    one(a,`${a}
cp "$compact/compact.go.txt" internal/journalgen/research_compact.go
cp "$compact/compact_test.go.txt" internal/journalgen/research_compact_test.go
cp "$compact/store_test.go.txt" "$st/research_local_compacted_pair_test.go"
node "$compact/overlay.mjs" apply internal/journalgen/journal.go internal/journalgen/research_direct.go internal/journalgen/proof.go`);
  });
  edit(aux,one=>one("rg -c '^DIRECT_RESTORE ' \"$out/race.txt\")\" -eq 3",
    "rg -c '^COMPACT_TRIAL ' \"$out/control-race.txt\")\" -eq 2"));
}else{
  assert.equal(mode,'apply');
  edit(file,one=>{
    one('type Journal struct {',`type Journal struct {
  localFrozen bool
  compacting sync.Mutex
  archiveEpoch uint64
  archiveLeases int
  retired []Part`);
    one('type manifest struct {','type manifest struct {\n LocalFrozen bool `json:",omitempty"`');
    one('func (j *Journal) Close()error{','func (j *Journal) Close()error{\n j.compacting.Lock()\n defer j.compacting.Unlock()');
    one('var pending *pendingPart',`var pending *pendingPart
 leased:=false
 defer func(){
  if leased{j.mu.Lock();j.archiveLeases--;j.archiveEpoch++;j.mu.Unlock()}
 }()`);
    one('m.Frozen=append([]Part{},j.cat.Frozen...)',`
  m.LocalFrozen=j.localFrozen
  m.Frozen=append([]Part{},j.cat.Frozen...)
  j.archiveLeases++;j.archiveEpoch++;leased=true`);
    one('p:=filepath.Join(bundle,"active.sqlite")',`
 if m.LocalFrozen{if err=cloneFrozen(ctx,j.root,bundle,m.Frozen);err!=nil{return}}
 p:=filepath.Join(bundle,"active.sqlite")`);
    one('if i==len(parts)-1{base=bundle}else if !validName(p.Name){return nil,0,errors.New("invalid frozen name")}',`
 if i!=len(parts)-1&&!validName(p.Name){return nil,0,errors.New("invalid frozen name")}
 if i==len(parts)-1||m.LocalFrozen{base=bundle}`);
  });
  edit(aux,one=>{
    one('if i==len(p.parts)-1{dir=p.bundle}','if m.LocalFrozen||i==len(p.parts)-1{dir=p.bundle}');
    one('from:=root\n  source:=p.Name','from:=root\n  if m.LocalFrozen{from=plan.bundle}\n  source:=p.Name');
  });
  edit(proof,one=>one('(e.Name()!=PeerName&&e.Name()!="active.sqlite")',
    '(e.Name()!=PeerName&&e.Name()!="active.sqlite"&&!validName(e.Name()))'));
}
