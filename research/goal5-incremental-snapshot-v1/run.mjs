import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {scorer} from '../goal5-score-workspace-v1/generate.mjs';
import {pageVariants,norms,benchmark} from '../goal5-posting-normalization-v1/generate.mjs';
import {incremental} from './generate.mjs';

assert.equal(process.argv.length,3);
const out=resolve(process.argv[2]);
mkdirSync(out);
const lab=mkdtempSync(join(tmpdir(),'ef-incremental-view-'));
const url=p=>new URL(p,import.meta.url), read=p=>readFileSync(url(p),'utf8');
const save=(name,text)=>writeFileSync(join(lab,name),text,{flag:'wx'});
const p='../goal5-posting-page-v1/', d='../goal5-posting-dense-v1/', w='../goal5-score-workspace-v1/';
const heap='../goal5-exact-heap-fusion-v1/heap.go.txt', hybrid='../goal5-packed-postings-v1/hybrid.go.txt';
try{
 for(const [name,source] of Object.entries({
  'hybrid.go':hybrid,'heap.go':heap,'page_test.go':p+'page_test.go.txt','dense.go':d+'dense.go.txt',
  'workspace.go':w+'workspace.go.txt','workspace_test.go':w+'workspace_test.go.txt',
  'merge.go':'../goal5-posting-merge-v1/merge.go.txt','reclaim_test.go':'../goal5-posting-reclaim-v1/reclaim_test.go.txt',
  'fold_test.go':'./fold_test.go.txt'
 }))copyFileSync(url(source),join(lab,name));
 save('page.go',pageVariants(read(p+'page.go.txt'),read(d+'dense.go.txt')));
 save('workspace_generated.go',norms(scorer(read(hybrid),read(heap))));
 save('fanout_test.go',benchmark(read('../goal5-posting-fanout-v1/fanout_test.go.txt')));
 let budget=read('../goal5-posting-budget-http-v1/budget_test.go.txt');
 const gate='if api.slot != nil && denseEligible(q) {';
 assert.equal(budget.split(gate).length,2);
 budget=budget.replace(gate,'if api.slot != nil && len(v.norm)==len(v.index.ids) && denseEligible(q) {');
 save('budget_test.go',budget);
 save('rebuild_test.go',incremental(read('../goal5-posting-rebuild-v1/rebuild_test.go.txt')));
 const env={...process.env,GO111MODULE:'off',GOTOOLCHAIN:'local',GOPROXY:'off',GOSUMDB:'off',GOWORK:'off',
  GOCACHE:join(lab,'cache'),GOMAXPROCS:'4',GOTELEMETRY:'off',EF_FANOUT_OUTPUT:join(out,'timings.jsonl')};
 for(const [name,args] of [
  ['race',['-race','-run','^Test(FoldedMutations|FoldedConcurrentSnapshot|BudgetAPI|ViewReclaim|RebuildIndexLimit)$']],
  ['study',['-run','^TestLoadedRebuild$']]
 ]){
  const run=spawnSync('go',['test','-count=1','-v',...args],{cwd:lab,env,encoding:'utf8',timeout:180000});
  const log=(run.stdout??'')+(run.stderr??'');
  writeFileSync(join(out,name+'.log'),log,{flag:'wx'});
  assert.equal(run.status,0,run.error??log);
 }
}finally{rmSync(lab,{recursive:true,force:true})}
