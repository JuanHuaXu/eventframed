import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const base=new URL('../goal4-cap-transfer-v1/run.mjs',import.meta.url);
let code=readFileSync(base,'utf8');
const first="import {fixture,routes} from './fixtures.mjs';";
assert.equal(code.split(first).length,2);
code=code.replace(first,()=>`import {fixture} from '${new URL('./fixtures.mjs',base).href}';\nimport {routes} from '${new URL('./routes.mjs',import.meta.url).href}';`);
code=code.replace(/from '([^']+)'/g,(_,s)=>
 'from '+JSON.stringify(s.includes('shrink.mjs')?new URL('../goal4-context-interaction-v1/interact.mjs',import.meta.url).href:s.startsWith('.')?new URL(s,base).href:s));
for(const [old,next] of [
 ["'balancedGuard','rankGuard','fixedCap'","'fixedCap','tripleQuad'"],
 ["const block=cells.length/3, buckets={ordinary:[],selected:[],late:[]};","const block=cells.length/4, buckets={selected:[],late:[],reserved:[],all:[]};"],
 ["72197381","117936051"],
 ["routes(data,seed).late;","routes(data,seed).late.schedule;"],
 ["s=routesByName[route],row={seed};","{schedule:s,attempts,accelerated}=routesByName[route],row={seed,attempts,accelerated};"],
]){
 assert.equal(code.split(old).length,2,old);
 code=code.replace(old,()=>next);
}
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
