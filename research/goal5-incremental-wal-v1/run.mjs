import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const prior=new URL('../goal5-incremental-snapshot-v1/run.mjs',import.meta.url);
let s=readFileSync(prior,'utf8');
s=s.replace(/from '(\.\.[^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL(path,prior).href));
for(const [a,b] of [
 ["import {incremental} from './generate.mjs';","import {modes as incremental,commitHook} from "+JSON.stringify(new URL('./generate.mjs',import.meta.url).href)+";"],
 ['const url=p=>new URL(p,import.meta.url)','const url=p=>new URL(p,'+JSON.stringify(prior.href)+')'],
 ["'fold_test.go':'./fold_test.go.txt'",`'wal_test.go':'../goal5-incremental-wal-v1/wal_test.go.txt',
 'digest_test.go':'../goal5-incremental-heap-v1/digest_test.go.txt'`],
 [" save('page.go',"," save('fold_test.go',commitHook(read('./fold_test.go.txt')));\n save('page.go',"],
 ['^Test(FoldedMutations|FoldedConcurrentSnapshot|BudgetAPI|ViewReclaim|RebuildIndexLimit)$',
  '^Test(FoldedMutations|FoldedConcurrentSnapshot|BudgetAPI|ViewReclaim|RebuildIndexLimit|SourceProcessCuts|SourceRejectsCorruption)$'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
