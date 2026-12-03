import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const base=new URL('../goal4-cap-transfer-v1/run.mjs',import.meta.url);
let code=readFileSync(base,'utf8').replace(/from '([^']+)'/g,(_,s)=>
 'from '+JSON.stringify(s.includes('shrink.mjs')?new URL('./interact.mjs',import.meta.url).href:s.startsWith('.')?new URL(s,base).href:s));
for(const [old,next] of [
 ["'rankGuard','fixedCap'","'fixedCap','twoTriple','tripleQuad'"],
 ["72197381","83173391"],
]){
 assert.equal(code.split(old).length,2);
 code=code.replace(old,()=>next);
}
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
