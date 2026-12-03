import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const f=process.argv[2];
let s=readFileSync(f,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('Active Part\n}', 'Active Part\n Peer *Part `json:",omitempty"`\n Meta []byte `json:",omitempty"`\n}');
one('func Open(root string,create bool)(*Journal,error){',`
func Open(root string,create bool)(*Journal,error){return openBound(root,"",create)}
func openBound(root,owner string,create bool)(*Journal,error){`);
one('if err=j.open(create);','if err=j.open(create,owner);');
one('func (j *Journal) open(create bool)error{','func (j *Journal) open(create bool,expected string)error{');
one('j.cat.Owner=hex.EncodeToString(owner[:])',
    'j.cat.Owner=hex.EncodeToString(owner[:])\n if expected!=""{j.cat.Owner=expected}');
one('if !validName(j.cat.Active)||len(j.cat.Owner)!=32',
    'if (expected!=""&&expected!=j.cat.Owner)||!validName(j.cat.Active)||len(j.cat.Owner)!=32');
one('func (j *Journal) Archive(name string)(bytesHashed int64,fence time.Duration,err error){',`
func (j *Journal) Archive(name string)(int64,time.Duration,error){
 return j.ArchivePaired(name,nil,nil,nil)
}
func (j *Journal) ArchivePaired(name string,peer func(*os.File)([]byte,error),release func(),before func()error)(bytesHashed int64,fence time.Duration,err error){`);
one('err=unix.Fclonefileat(int(source.Fd()),int(d.Fd()),"active.sqlite",unix.CLONE_NOFOLLOW)',
    'if peer!=nil{m.Meta,err=peer(d);if err!=nil{return 0,err}}\n err=unix.Fclonefileat(int(source.Fd()),int(d.Fd()),"active.sqlite",unix.CLONE_NOFOLLOW)');
one('p:=filepath.Join(bundle,"active.sqlite")',`
 if release!=nil{release()}
 if before!=nil{if err=before();err!=nil{return}}
 if peer!=nil{
  path:=filepath.Join(bundle,PeerName)
  if err=os.Chmod(path,0600);err!=nil{return}
  if err=syncFile(path);err!=nil{return}
  p,e:=component(path)
  if e!=nil{err=e;return}
  m.Peer=&p
 }
 p:=filepath.Join(bundle,"active.sqlite")`);
writeFileSync(f,s);
