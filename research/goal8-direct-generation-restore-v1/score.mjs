import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.argv[2]??here;
const prior=process.argv[3]??join(here,'../goal8-capture-group-paired-load-v1/score.mjs');
let source=readFileSync(prior,'utf8');
function one(a,b){
  assert.equal(source.split(a).length,2,a);
  source=source.replace(a,()=>b);
}
one("const arms=['single','group','single-backup','group-backup']",
    "const arms=['group','group-map-backup','group-direct-backup']");
one('const offers=','const shortOffers=');
one("tag='CAPTURE_GROUP '","tag='DIRECT_RESTORE '");
one('    assert.equal(r.rotations.length,3);',[
  "    const blocks=r.arrival==='mixed'?4:1;",
  '    const offers=Array.from({length:blocks},(_,i)=>shortOffers.map(at=>at+i*6e9)).flat();',
  '    assert.equal(r.rotations.length,3*blocks);',
].join('\n'));
one('assert.equal(xs.length,n);','assert.equal(xs.length,n*blocks);');
one('s.restored===6','s.restored===24');
one("['steady/108761','steady/699281','burst/108761','burst/699281']","['mixed/599881','mixed/149927']");
one("['burst/108761']","['burst/599881']");
one("batchReference=g[arm.endsWith('-backup')?'single-backup':'single']",
    "batchReference=g[arm.endsWith('-backup')?'group-map-backup':'group']");
one("const noBackup=g[arm.startsWith('group')?'group':'single'];","const noBackup=g.group;");
one('vsCapOne:noninferior(batchReference)','vsMap:noninferior(batchReference)');
one('      s.restored=0;','      s.restored=0;s.sealed=0;s.restoreBudget=[];s.restoreSamples=[];');
one('          assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0);',[
  '          s.sealed++;',
  '          if(b.restore_budget_rows!==undefined){',
  "            assert.equal(arm,'group-map-backup');",
  '            assert.ok(b.restore_budget_rows>2048||b.restore_budget_bytes>64*2**20);',
  '            assert.ok(!b.restore_ns&&!b.snapshot&&!b.journal_rows);',
  '            s.restoreBudget.push({offer:b.offer,rows:b.restore_budget_rows,bytes:b.restore_budget_bytes});',
  '            continue;',
  '          }',
  '          assert.ok(b.snapshot>0&&b.journal_rows>0&&b.restore_ns>0&&b.restore_alloc>0);',
  '          s.restoreSamples.push({offer:b.offer,rows:b.journal_rows,ns:b.restore_ns,alloc:b.restore_alloc});',
].join('\n'));
const base=JSON.parse(execFileSync(process.execPath,['--input-type=module','-',dir],
  {input:source,encoding:'utf8'}));
function read(k){
  const f=join(dir,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const name of ['control','control-race']){
  const log=read(name);
  for(const n of ['TestResearchDirectBudget','TestResearchDirectPair/wrong-owner',
    'TestResearchDirectPair/duplicate','TestResearchDirectProcessCuts/direct-before-install',
    'TestResearchDirectProcessCuts/direct-after-install']){
    assert.ok(log.includes('--- PASS: '+n+' ('),n);
  }
}
function stats(samples){
  const out={n:samples.length};
  for(const k of ['ns','alloc']){
    const xs=samples.map(s=>s[k]).sort((a,b)=>a-b);
    out[k]={median:xs[Math.ceil(xs.length/2)-1]??null,max:xs.at(-1)??null};
  }
  return out;
}
const matchedRestores={};
for(const [id,g] of Object.entries(base.ordinary)){
  const direct=g['group-direct-backup'], map=g['group-map-backup'];
  const both=new Set(map.restoreSamples.map(s=>s.offer));
  const cmp=direct.restoreSamples.filter(s=>both.has(s.offer));
  matchedRestores[id]={map:stats(map.restoreSamples.filter(s=>cmp.some(x=>x.offer===s.offer))),
    direct:stats(cmp),directOnly:stats(direct.restoreSamples.filter(s=>!both.has(s.offer)))};
}
console.log(JSON.stringify({...base,matchedRestores},null,2));
