import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const path='internal/store/libravdbstore/research_archive_handler_load_test.go';
let s=readFileSync(path,'utf8');
for(const [a,b] of [
 ['[]string{"native20-50","exact20-50","exact20-50","native20-50"}',
  '[]string{"exact20-50","native20-50","native20-50","exact20-50","native20-50","exact20-50","exact20-50","native20-50"}'],
 ['"2237","2269"}[i/2]','"2309","2339","2351","2381"}[i/2]'],
 ['if i>=2{recallRate="200"}','if i>=4{recallRate="200"}'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
writeFileSync(path,s);
