import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(path,fn){
  let s=readFileSync(path,'utf8');
  fn((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);},
    (a,b,repl)=>{const p=s.indexOf(a),q=s.indexOf(b,p);assert.ok(p>=0&&q>p,a);s=s.slice(0,p)+repl+s.slice(q);});
  writeFileSync(path,s);
}
const [journal,store,control,handler]=process.argv.slice(2);
edit(journal,one=>{
  one('"bytes"','"bytes"\n"context"');
  one('release func(),before func()error)(bytesHashed int64,fence time.Duration,err error){',`
 release func(),before func()error)(int64,time.Duration,error){
 return j.archiveBudgeted(context.Background(),name,peer,release,before,false)
}
func (j *Journal) archiveBudgeted(ctx context.Context,name string,peer func(*os.File)([]byte,error),release func(),before func()error,allowPending bool)(bytesHashed int64,fence time.Duration,err error){`);
  one('var m manifest\n\tfence,err=func()', 'var m manifest\n var pending *pendingPart\n fence,err=func()');
  one('if j.cat.Pending!=nil{return 0,ErrPending}\n if e:=os.Mkdir(bundle,0700);',`
  if err:=ctx.Err();err!=nil{return 0,err}
  if j.cat.Pending!=nil{
   if !allowPending{return 0,ErrPending}
   x:=*j.cat.Pending
   pending=&x
  }
  if e:=os.Mkdir(bundle,0700);`);
  one('if release!=nil{release()}\n if before!=nil',`
 if release!=nil{release()}
 if pending!=nil{
  p,e:=j.waitForCapturedProof(ctx,m.Owner,m.Frozen,*pending)
  if e!=nil{err=e;return}
  m.Frozen=append(m.Frozen,p)
 }
 if before!=nil`);
  one('var total int64\n\tparts:=','var total,payloadBytes int64\n parts:=');
  one('collect(db,m.Owner,want)','collectBounded(db,m.Owner,want,&payloadBytes)');
  one('func collect(db *sql.DB,owner string,to map[string][]byte)error{',`
func collect(db *sql.DB,owner string,to map[string][]byte)error{
 return collectBounded(db,owner,to,nil)
}
func collectBounded(db *sql.DB,owner string,to map[string][]byte,used *int64)error{`);
  one('to[id]=payload',`
  if used!=nil{
   *used+=int64(len(payload))
   if len(to)>=MaxRestoreRows||*used>MaxRestoreBytes{return errors.New("archive exceeds restore budget")}
  }
  to[id]=payload`);
});
edit(store,one=>{
  one('"context"','"context"\n"bytes"\n"maps"\n"golang.org/x/sys/unix"');
  one('func (s *Store) ResearchGenerationPair(ctx context.Context,name string,before func()error)(int64,time.Duration,error){',`
func (s *Store) ResearchGenerationPair(ctx context.Context,name string,before func()error)(int64,time.Duration,error){
 return s.researchGenerationPair(ctx,name,before,false)
}
func (s *Store) ResearchGenerationPairAfterProof(ctx context.Context,name string,before func()error)(int64,time.Duration,error){
 return s.researchGenerationPair(ctx,name,before,true)
}
func (s *Store) ResearchCancelGenerationStage(name string)error{
 err:=journalgen.CancelUnsealedPair(s.generationRoot(),name)
 if errors.Is(err,os.ErrNotExist){return nil}
 return err
}
func (s *Store) researchGenerationPair(ctx context.Context,name string,before func()error,allowPending bool)(int64,time.Duration,error){`);
  one('n,_,err:=s.gen.ArchivePaired(name,func(dir *os.File)([]byte,error){','peer:=func(dir *os.File)([]byte,error){');
  one('},release,before)\n\trelease()',`
 }
 var n int64
 var err error
 if allowPending{n,_,err=s.gen.ArchiveAfterProof(ctx,name,peer,release,before)
 }else{n,_,err=s.gen.ArchivePaired(name,peer,release,before)}
 release()`);
  one('if err=os.Mkdir(dest,0700);err!=nil{return nil,err}\n\tcfg.Path=filepath.Join(dest,journalgen.PeerName)',`
 if _,err=os.Lstat(dest);!errors.Is(err,os.ErrNotExist){return nil,errors.New("restore destination is not new")}
 stage,err:=os.MkdirTemp(filepath.Dir(dest),".generation-restore-")
 if err!=nil{return nil,err}
 defer os.RemoveAll(stage)
 cfg.Path=filepath.Join(stage,journalgen.PeerName)`);
  one('for id,body:=range rows{\n\t\tif err=j.Put(id,body);err!=nil{_ =j.Close();return nil,err}\n\t}\n\tif err=j.Close();err!=nil{return nil,err}',
    'if err=errors.Join(j.ImportVerified(rows),j.Close());err!=nil{return nil,err}');
  one('if x.Snapshot(context.Background())!=snap{_ =x.Close();return nil,errors.New("paired corpus snapshot mismatch")}\n\treturn x,nil',`
 gotRows,e:=x.gen.Entries()
 match:=x.Snapshot(context.Background())==snap&&maps.EqualFunc(rows,gotRows,bytes.Equal)
 if err=errors.Join(e,x.Close());err!=nil{return nil,err}
 if !match{return nil,errors.New("rebuilt corpus or receipt mismatch")}
 if err=syncPath(stage);err!=nil{return nil,err}
 if err=unix.RenamexNp(stage,dest,unix.RENAME_EXCL);err!=nil{return nil,err}
 if err=syncPath(filepath.Dir(dest));err!=nil{return nil,err}
 cfg.Path=filepath.Join(dest,journalgen.PeerName)
 return Open(cfg)`);
});
edit(control,one=>one('_ =x.Close();t.Fatal("restored tampered native corpus")\n\t}',`
 _ =x.Close();t.Fatal("restored tampered native corpus")
 }
 if _,err=os.Stat(filepath.Join(root,"tampered"));!errors.Is(err,os.ErrNotExist){t.Fatalf("tampered directory published: %v",err)}
 if x,err:=s.ResearchRestoreGenerationPair("backup-native",filepath.Join(root,"restored"),recoveryConfig("",""));err==nil{
  _ =x.Close();t.Fatal("overwrote existing restore")
 }`));
edit(handler,one=>{
  one('"none","timer","gen-only","gen-timer"','"none","timer","gen-timer","gen-proof"');
  one('backupMode=="gen-only"||backupMode=="gen-timer"','backupMode=="gen-proof"||backupMode=="gen-timer"');
  one('if backupMode=="timer"||backupMode=="gen-timer"{','if backupMode=="timer"||generation{');
  one('if generation{_,held,err=f.db.ResearchGenerationPair(ctx,filepath.Base(b.bundle),admit)',`
     if backupMode=="gen-proof"{
      budget,cancel:=context.WithDeadline(ctx,at.Add(1400*time.Millisecond))
      _,held,err=f.db.ResearchGenerationPairAfterProof(budget,filepath.Base(b.bundle),admit)
      cancel()
     }else if generation{_,held,err=f.db.ResearchGenerationPair(ctx,filepath.Base(b.bundle),admit)`);
  one('if err=removeUnsealed(b.bundle);err!=nil{b.Err=err.Error()}else{b.Clean=true}',
      'if generation{err=f.db.ResearchCancelGenerationStage(filepath.Base(b.bundle))}else{err=removeUnsealed(b.bundle)}\n if err!=nil{b.Err=err.Error()}else{b.Clean=true}');
  one('GEN_PAIRED %s','PROOF_PAIRED %s');
});
