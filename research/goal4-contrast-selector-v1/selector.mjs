import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {balanced} from '../goal4-balanced-information-v1/balance.mjs';

export function contrastScore(n0,n1,s0,s1) {
 if(Math.min(n0,n1)<2)return -Infinity;
 return (s1/n1-s0/n0)**2*(n0*n1/(n0+n1));
}

let source=readFileSync(new URL('../goal4-triple-anchor-v1/replay.mjs',import.meta.url),'utf8');
for(const [old,next] of [
 ['"../goal4-parity-missing-v1/learner.mjs"',JSON.stringify(new URL('../goal4-parity-missing-v1/learner.mjs',import.meta.url).href)],
 ['"contrast", "contrastGuard"].includes(arm)','"contrast", "contrastGuard", "rankGuard", "gainGuard"].includes(arm)'],
 ['const contrast = arm === "contrast" || arm === "contrastGuard";','const ranked = arm === "rankGuard" || arm === "gainGuard";\n  const contrast = arm === "contrast" || arm === "contrastGuard" || ranked;'],
 ['const guarded = arm === "guard" || arm === "contrastGuard";','const guarded = arm === "guard" || arm === "contrastGuard" || ranked;'],
 ['coeffs[j] = clip(.325 * (sums[b] / (totals[b] + 4) - sums[a] / (totals[a] + 4)), -.2, .2);','coeffs[j] = ranked ? balanced(totals[a],totals[b],sums[a],sums[b]) : clip(.325 * (sums[b] / (totals[b] + 4) - sums[a] / (totals[a] + 4)), -.2, .2);'],
 ['if (matured >= 12) for (let j = 0; j < width; j++) {','if(ranked && matured >= 12){\n      let best=-Infinity;\n      for(let j=0;j<width;j++){\n        if(Math.min(totals[2*j],totals[2*j+1])<2)continue;\n        const score=arm==="rankGuard"?contrastScore(totals[2*j],totals[2*j+1],sums[2*j],sums[2*j+1]):gains[j];\n        if(score>best){best=score;leader=j;}\n      }\n      if(leader>=0){active[activeCount++]=leader;odds[leader]=Math.exp(2*gains[leader]);}\n      } else if (matured >= 12) for (let j = 0; j < width; j++) {'],
]){
 assert.equal(source.split(old).length,2,old);
 source=source.replace(old,()=>next);
}
source=balanced.toString()+'\n'+contrastScore.toString().replace(/^export /,'')+'\n'+source;
export const {replay}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
