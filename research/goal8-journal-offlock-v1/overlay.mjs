import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const f=process.argv[2];
let s=readFileSync(f,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('Active string\n}', 'Active string\n Pending *pendingPart `json:",omitempty"`\n}');
one('mu sync.Mutex','mu sync.Mutex\n rotating sync.Mutex\n activeWitness witness\n serialFence time.Duration');
one('var err error\n\tj.db,err=openActive', 'if err:=j.resolveOnOpen();err!=nil{return err}\n var err error\n j.db,err=openActive');
one('return j.index(j.db,j.cat.Active)','if err:=j.index(j.db,j.cat.Active);err!=nil{return err}\n j.activeWitness,err=scanWitness(j.db)\n return err');
one('func (j *Journal) Close()error{', 'func (j *Journal) Close()error{\n j.rotating.Lock()\n defer j.rotating.Unlock()');
one('j.ids[id]=j.cat.Active\n\treturn nil','j.ids[id]=j.cat.Active\n j.activeWitness.add(id,payload)\n return nil');
one('func (j *Journal) Rotate()(int64,error){',
    'func (j *Journal) Rotate()(int64,error){\n j.rotating.Lock()\n defer j.rotating.Unlock()');
one('\tdefer j.mu.Unlock()\n\tif j.db==nil{return 0,errors.New("journal closed or needs recovery")}',
    'start:=time.Now()\n defer func(){j.serialFence=time.Since(start);j.mu.Unlock()}()\n if j.db==nil{return 0,errors.New("journal closed or needs recovery")}');
one('newName,err:=makePart(j.root,j.cat.Owner)','if j.cat.Pending!=nil{return 0,ErrPending}\n newName,err:=makePart(j.root,j.cat.Owner)');
one('next:=catalog{j.cat.Owner,append(append([]Part{},j.cat.Frozen...),p),newName}',
    'next:=catalog{Owner:j.cat.Owner,Frozen:append(append([]Part{},j.cat.Frozen...),p),Active:newName}');
one('j.db,err=openActive(filepath.Join(j.root,newName),next.Owner)\n\treturn p.Bytes,err',
    'j.db,err=openActive(filepath.Join(j.root,newName),next.Owner)\n j.activeWitness=witness{}\n return p.Bytes,err');
one('if err=os.Mkdir(bundle,0700);err!=nil{return}\n\tvar m manifest','var m manifest');
one('m.Owner=j.cat.Owner',
    'if j.cat.Pending!=nil{return 0,ErrPending}\n if e:=os.Mkdir(bundle,0700);e!=nil{return 0,e}\n m.Owner=j.cat.Owner');
writeFileSync(f,s);
