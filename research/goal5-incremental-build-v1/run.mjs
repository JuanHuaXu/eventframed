import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const prior=new URL('../goal5-incremental-snapshot-v1/run.mjs',import.meta.url);
const builderURL=JSON.stringify(new URL('./generate.mjs',import.meta.url).href);
let s=readFileSync(prior,'utf8');
s=s.replace(/from '(\.\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL(path,prior).href));
for(const [a,b] of [
 ["import {incremental} from './generate.mjs';","import {builderModes as incremental,packedBuilder} from "+builderURL+";"],
 ['const url=p=>new URL(p,import.meta.url)','const url=p=>new URL(p,'+JSON.stringify(prior.href)+')'],
 ["'hybrid.go':hybrid,",""],
 ["'fold_test.go':'./fold_test.go.txt'",`'fold_test.go':'./fold_test.go.txt',
  'digest_test.go':'../goal5-incremental-heap-v1/digest_test.go.txt',
  'builder_test.go':'../goal5-incremental-build-v1/builder_test.go.txt'`],
 [" save('page.go',", " save('hybrid.go',packedBuilder(read(hybrid)));\n save('page.go',"],
 ["EF_FANOUT_OUTPUT:join(out,'timings.jsonl')","EF_FANOUT_OUTPUT:join(out,'timings.jsonl'),EF_COLD_BUILD:join(out,'cold.jsonl')"],
 ['^Test(FoldedMutations|FoldedConcurrentSnapshot|BudgetAPI|ViewReclaim|RebuildIndexLimit)$',
  '^Test(FoldedMutations|FoldedConcurrentSnapshot|BudgetAPI|ViewReclaim|RebuildIndexLimit|LeanBuilderExact|BudgetDigest)$'],
 ["  ['study',['-run','^TestLoadedRebuild$']]","  ['cold',['-run','^TestLeanColdBuild$']],\n  ['study',['-run','^TestLoadedRebuild$']]"],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
