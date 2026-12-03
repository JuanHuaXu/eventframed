import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(f,pairs){
  let s=readFileSync(f,'utf8');
  for(const [a,b] of pairs){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
  writeFileSync(f,s);
}
const [phase,cut,handler]=process.argv.slice(2);
edit(phase,[
  ['gap time.Duration,diagnostic bool,observe func(string,time.Time,time.Time)) (time.Duration,error) {',`
  gap time.Duration,diagnostic bool,observe func(string,time.Time,time.Time)) (time.Duration,error) {
 return s.ResearchClonePairHash(ctx,out,beforeSeal,gap,diagnostic,observe,nil)
}
func (s *Store) ResearchClonePairHash(ctx context.Context,out string,beforeSeal func()error,
  gap time.Duration,diagnostic bool,observe func(string,time.Time,time.Time),sideHash func(string)(string,error)) (time.Duration,error) {`],
  ['*p.digest,e=hashCopy(filepath.Join(out,p.name),"")',`
   path:=filepath.Join(out,p.name)
   if p.name==pairSide&&sideHash!=nil{*p.digest,e=sideHash(path)}else{*p.digest,e=hashCopy(path,"")}`],
]);
edit(cut,[['_,e=s.ResearchClonePairProfile(context.Background(),out,nil,8*time.Millisecond,false,nil)',`
  ctx:=context.Background()
  _,e=s.ResearchClonePairHash(ctx,out,nil,0,false,nil,func(path string)(string,error){
   d,_,err:=ResearchHashBuffered(ctx,path,true)
   return d,err
  })`]]);
edit(handler,[
  ['612289,873991','578419,767267'],
  ['seed==873991','seed==767267'],
  ['"none","timer","stagger","diagnostic"','"none","timer","buffered","nocache"'],
  ['  Phases []span `json:"phases"`',`
  Phases []span \`json:"phases"\`
  Hash libravdbstore.ResearchHashIO \`json:"hash_io"\``],
  ['     gap:=time.Duration(0)\n     if backupMode=="stagger"{gap=8*time.Millisecond}',`
     var sideHash func(string)(string,error)
     if backupMode=="buffered"||backupMode=="nocache"{
      sideHash=func(path string)(string,error){
       d,m,err:=libravdbstore.ResearchHashBuffered(ctx,path,backupMode=="nocache")
       b.Hash=m
       return d,err
      }
     }`],
  ['f.db.ResearchClonePairProfile(ctx,b.bundle,func()error{','f.db.ResearchClonePairHash(ctx,b.bundle,func()error{'],
  ['},gap,backupMode=="diagnostic",func(label string,start,end time.Time){',
   '},0,false,func(label string,start,end time.Time){'],
  ['b.Phases=append(b.Phases,span{label,start.Sub(origin).Nanoseconds(),end.Sub(origin).Nanoseconds()})\n     })',
   'b.Phases=append(b.Phases,span{label,start.Sub(origin).Nanoseconds(),end.Sub(origin).Nanoseconds()})\n     },sideHash)'],
  ['SEAL_PHASES %s','HASH_IO %s'],
]);
