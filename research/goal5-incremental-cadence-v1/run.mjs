import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const prior=new URL('../goal5-incremental-snapshot-v1/run.mjs',import.meta.url);
let s=readFileSync(prior,'utf8');
s=s.replace(/from '(\.\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL(path,prior).href));
const module=path=>JSON.stringify(new URL(path,import.meta.url).href);
for(const [a,b] of [
 ["import {incremental} from './generate.mjs';",`
  import {modes as incremental,cadenceQueue} from ${module('./generate.mjs')};
  import {packedBuilder} from ${module('../goal5-incremental-build-v1/generate.mjs')};`],
 ['const url=p=>new URL(p,import.meta.url)','const url=p=>new URL(p,'+JSON.stringify(prior.href)+')'],
 ["'hybrid.go':hybrid,",""],
 ["'fold_test.go':'./fold_test.go.txt'",`
 'cadence_test.go':'../goal5-incremental-cadence-v1/cadence_test.go.txt',
 'digest_test.go':'../goal5-incremental-heap-v1/digest_test.go.txt'`],
 [" save('page.go',",`
 save('hybrid.go',packedBuilder(read(hybrid)));
 save('fold_test.go',cadenceQueue(read('./fold_test.go.txt')));
 save('page.go',`],
 ['^Test(FoldedMutations|FoldedConcurrentSnapshot|BudgetAPI|ViewReclaim|RebuildIndexLimit)$',
  '^Test(FoldedMutations|FoldedConcurrentSnapshot|BudgetAPI|ViewReclaim|RebuildIndexLimit|RebuildCadence|BudgetDigest)$'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
