import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('type Config struct {','type Config struct {\n\tLabFlat bool');
one('\t\tlibra.WithHNSW(16, 200, 100),\n','\t\tindex,\n');
one('\toptions := []libra.CollectionOption{','\tindex := libra.WithHNSW(16, 200, 100)\n\tif s.config.LabFlat { index = libra.WithFlat() }\n\toptions := []libra.CollectionOption{');
s+='\nfunc(s *Store) LabIndexType(ctx context.Context,tenant string)(string,error){\n'+
  '\tc,e:=s.collection(ctx,tenant); if e!=nil{return "",e}; return c.Stats(ctx).IndexType,nil\n}\n';
writeFileSync(path,s);
