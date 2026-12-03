import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const f=process.argv[2];
let s=readFileSync(f,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one(`func (s *Store) ResearchBackupPair(ctx context.Context, out string) error {
	s.writeMu.Lock()
	defer s.writeMu.Unlock()`,`func (s *Store) ResearchBackupPair(ctx context.Context,out string)error{
 return s.researchBackupPair(ctx,out,false)
}
func (s *Store) researchBackupPair(ctx context.Context, out string, optimistic bool) error {
	s.writeMu.Lock()
  locked:=true
	defer func(){if locked{s.writeMu.Unlock()}}()`);
one('manifest := pairedManifest{Version: 1, Snapshot: s.snapshot}',`
 manifest := pairedManifest{Version: 1, Snapshot: s.snapshot}
 var before researchPairStamp
 if optimistic {
  var e error
  before,e=s.researchPairStamp(ctx)
  if e!=nil{return e}
  s.writeMu.Unlock()
  locked=false
 }`);
one('cut("backup-copied")',`cut("backup-copied")
 if optimistic {
  s.writeMu.Lock()
  after,err:=s.researchPairStamp(ctx)
  s.writeMu.Unlock()
  if err!=nil{return err}
  if before!=after{return ErrResearchPairChanged}
 }`);
writeFileSync(f,s);
