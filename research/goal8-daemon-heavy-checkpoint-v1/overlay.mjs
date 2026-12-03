import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const path=process.argv[2];
const source=readFileSync(path,'utf8');
const initial=String.raw`'order:=[]string{"fast-wake-pair-boot","fast-wake-pair-flat-boot","fast-wake-pair-large-boot","fast-wake-pair-flat-large-boot"}'`;
const experiment=String.raw`'order:=[]string{"fast-wake-pair-flat-large-boot","fast-wake-pair-flat-large-checkpoint-boot"}'`;
const swap=String.raw`one('if i==1{order[0],order[3]=order[3],order[0];order[1],order[2]=order[2],order[1]}',
      'if i==1{order[0],order[1]=order[1],order[0]}');`;
assert.equal(source.split(initial).length,2);
assert.equal(source.split(initial+');').length,2);
writeFileSync(path,source.replace(initial+');',()=>experiment+');\n    '+swap));
