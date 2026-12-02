import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {balanced} from '../goal4-balanced-information-v1/balance.mjs';

export function trueMaskIndex(seed){
  let x=seed|0||1;x^=x<<13;x^=x>>>17;x^=x<<5;
  const shift=Math.floor((x>>>0)/2**32*6);
  const rotated=((14<<shift)|(14>>>(6-shift)))&63;
  let idx=0;
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++,idx++){
    if(((1<<i)|(1<<j)|(1<<k))===rotated)return idx;
  }
  throw Error('unknown mask');
}

let source=readFileSync(new URL('../goal4-triple-anchor-v1/replay.mjs',import.meta.url),'utf8');
for(const [a,b] of [
 ['"../goal4-parity-missing-v1/learner.mjs"',JSON.stringify(new URL('../goal4-parity-missing-v1/learner.mjs',import.meta.url).href)],
 ['stop = data.length, trace = false)', 'stop = data.length, trace = false, target = null)'],
 ['"contrast", "contrastGuard"].includes(arm)','"contrast", "contrastGuard", "balancedGuard", "supportGuard"].includes(arm)'],
 ['  const contrast = arm === "contrast" || arm === "contrastGuard";',
  '  const researchBalanced = arm === "balancedGuard" || arm === "supportGuard";\n  const contrast = arm === "contrast" || arm === "contrastGuard" || researchBalanced;'],
 ['  const guarded = arm === "guard" || arm === "contrastGuard";',
  '  const guarded = arm === "guard" || arm === "contrastGuard" || researchBalanced;'],
 ['coeffs[j] = clip(.325 * (sums[b] / (totals[b] + 4) - sums[a] / (totals[a] + 4)), -.2, .2);',
  'coeffs[j] = researchBalanced ? balanced(totals[a],totals[b],sums[a],sums[b]) : clip(.325 * (sums[b] / (totals[b] + 4) - sums[a] / (totals[a] + 4)), -.2, .2);'],
 ['if (gains[j] < minGain || Math.min(totals[2 * j], totals[2 * j + 1]) < 2) continue;',
  'if ((arm !== "supportGuard" && gains[j] < minGain) || Math.min(totals[2*j],totals[2*j+1])<2) continue;'],
 ['  let ticks = 0;', '  let ticks = 0;\n  const diagnostic=target===null?null:[];'],
 ['    forecasts[t] = veto ? p : proposal;',
  '    forecasts[t] = veto ? p : proposal;\n    if(diagnostic){const ready=matured>=12&&Math.min(totals[2*target],totals[2*target+1])>=2;\n     diagnostic.push({ready,active:active.subarray(0,activeCount).includes(target),veto,proposed:leader>=0,p,\n     oracle:p+.60*(estimate(cells[off+target],p)-p)});\n    }'],
 ['...(traceProposals ? { traceProposals } : {})','...(traceProposals ? { traceProposals } : {}), ...(diagnostic?{diagnostic}:{})'],
]){
 assert.equal(source.split(a).length,2,a);
 source=source.replace(a,()=>b);
}
source=balanced.toString().replace('export ','')+'\n'+source;
export const {replay}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
