import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export function balanced(negative,positive,negSum,posSum) {
  if(negative<=0||positive<=0)return 0;
  const n=negative+positive;
  // The intercept is a nuisance. Only the residual contrast is shrunk.
  return Math.max(-.20,Math.min(.20,.325*(posSum/positive-negSum/negative)*
    (4*negative*positive)/(4*negative*positive+4*n)));
}

const original=new URL('../goal4-triple-anchor-v1/replay.mjs',import.meta.url);
const cohort=new URL('../goal4-parity-missing-v1/learner.mjs',import.meta.url);
let source=readFileSync(original,'utf8');
for(const [a,b] of [
 ['"../goal4-parity-missing-v1/learner.mjs"',JSON.stringify(cohort.href)],
 ['"contrast", "contrastGuard"].includes(arm)','"contrast", "contrastGuard", "balanced", "balancedGuard"].includes(arm)'],
 ['  const contrast = arm === "contrast" || arm === "contrastGuard";',
  '  const researchBalanced = arm === "balanced" || arm === "balancedGuard";\n  const contrast = arm === "contrast" || arm === "contrastGuard" || researchBalanced;'],
 ['  const guarded = arm === "guard" || arm === "contrastGuard";',
  '  const guarded = arm === "guard" || arm === "contrastGuard" || arm === "balancedGuard";'],
 ['coeffs[j] = clip(.325 * (sums[b] / (totals[b] + 4) - sums[a] / (totals[a] + 4)), -.2, .2);',
  'coeffs[j] = researchBalanced ? balanced(totals[a],totals[b],sums[a],sums[b]) : clip(.325 * (sums[b] / (totals[b] + 4) - sums[a] / (totals[a] + 4)), -.2, .2);'],
]){
  assert.equal(source.split(a).length,2,a);
  source=source.replace(a,()=>b);
}
source=balanced.toString().replace('export ','')+'\n'+source;
export const {replay}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
