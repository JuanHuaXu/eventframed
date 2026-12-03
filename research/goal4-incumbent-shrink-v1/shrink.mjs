import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export function freshness(t,issue) {
 return issue<0?.5:.5+.5*2**(-(t-issue)/16);
}
export function newerSupport(old,issue,gain) {
 return gain>0?Math.max(old,issue):old;
}

const origin=new URL('../goal4-contrast-selector-v1/selector.mjs',import.meta.url);
let code=readFileSync(origin,'utf8')
 .replaceAll('import.meta.url',JSON.stringify(origin.href))
 .replace("'../goal4-balanced-information-v1/balance.mjs'",JSON.stringify(new URL('../goal4-balanced-information-v1/balance.mjs',import.meta.url).href));
for(const [old,next] of [
 ['"rankGuard", "gainGuard"].includes(arm)','"rankGuard", "gainGuard", "fixedCap", "ageShrink"].includes(arm)'],
 ['const ranked = arm === "rankGuard" || arm === "gainGuard";','const ranked = ["rankGuard","gainGuard","fixedCap","ageShrink"].includes(arm);'],
 ['const score=arm==="rankGuard"?','const score=arm!=="gainGuard"?'],
]){
 assert.equal(code.split(old).length,2);
 code=code.replace(old,()=>next);
}
const edits=[
 ['let ticks = 0;', 'let ticks = 0;\n  const last=new Int32Array(arm==="ageShrink"?width:0).fill(-1);'],
 ['gains[j] = .97 * gains[j] + baseLoss - e * e;','gains[j] = .97 * gains[j] + baseLoss - e * e;\n        if(last.length)last[j]=newerSupport(last[j],issue,baseLoss-e*e);'],
 ['forecasts[t] = veto ? p : proposal;','if(veto)forecasts[t]=p;\n    else if(arm==="fixedCap")forecasts[t]=p+clip(proposal-p,-.08,.08);\n    else if(last.length&&leader>=0)forecasts[t]=p+(proposal-p)*freshness(t,last[leader]);\n    else forecasts[t]=proposal;'],
 ['recent, coeffs].reduce','recent, coeffs, last].reduce'],
];
const anchor='source=balanced.toString()';
assert.equal(code.split(anchor).length,2);
const overlay=edits.map(([a,b])=>`assert.equal(source.split(${JSON.stringify(a)}).length,2);source=source.replace(${JSON.stringify(a)},()=>${JSON.stringify(b)});\n`).join('');
const helpers=[freshness,newerSupport].map(fn=>fn.toString()).join('\n');
code=code.replace(anchor,()=>overlay+anchor).replace("contrastScore.toString().replace(/^export /,'')","contrastScore.toString().replace(/^export /,'')+'\\n'+"+JSON.stringify(helpers));
export const {replay}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
