import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
const marker='func(l *labLedger) book(now uint64,v labVerifiedView,offers []uint64,stage func())(int,error){';
assert.equal(s.split(marker).length,2);
s=s.replace(marker,marker+'\n return l.bookIntent(now,v,offers,stage,nil)\n}\n'+
  'func(l *labLedger) bookIntent(now uint64,v labVerifiedView,offers []uint64,stage func(),attach func(*sql.Tx)error)(int,error){');
const cut=' if stage!=nil{stage()}';
assert.equal(s.split(cut).length,2);
s=s.replace(cut,' if attach!=nil{if e=attach(tx);e!=nil{return 0,e}}\n'+cut);
writeFileSync(path,s);
