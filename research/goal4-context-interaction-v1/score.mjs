import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const base=new URL('../goal4-cap-transfer-v1/score.mjs',import.meta.url);
let code=readFileSync(base,'utf8');
const old="'rankGuard','fixedCap','balancedGuard'";
assert.equal(code.split(old).length,2);
code=code.replace(old,"'fixedCap','twoTriple','tripleQuad','balancedGuard'");
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
