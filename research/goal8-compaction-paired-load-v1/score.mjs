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
    "const arms=['group','group-direct-backup','group-compact','group-compact-backup']");
one('const offers=','const shortOffers=');
one("tag='CAPTURE_GROUP '","tag='PART_LOAD '");
one('    assert.equal(r.rotations.length,3);',[
  "    const blocks=r.arrival==='mixed'?4:1;",
  '    const offers=Array.from({length:blocks},(_,i)=>shortOffers.map(at=>at+i*6e9)).flat();',
  '    assert.equal(r.rotations.length,10*blocks);',
].join('\n'));
one('assert.equal(xs.length,n);','assert.equal(xs.length,n*blocks);');
one('s.restored===6','s.restored===24');
one("['steady/108761','steady/699281','burst/108761','burst/699281']","['mixed/414197','mixed/786433']");
one("['burst/108761']","['burst/414197']");
one("batchReference=g[arm.endsWith('-backup')?'single-backup':'single']",
    "batchReference=g[arm.endsWith('-backup')?'group-direct-backup':'group']");
one("const noBackup=g[arm.startsWith('group')?'group':'single'];",
    "const noBackup=g[arm.startsWith('group-compact')?'group-compact':'group'];");
one('vsCapOne:noninferior(batchReference)','vsRotationOnly:noninferior(batchReference)');
const base=JSON.parse(execFileSync(process.execPath,['--input-type=module','-',dir],
  {input:source,encoding:'utf8'}));

function read(k){
  const f=join(dir,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const k of ['control','control-race']){
  const log=read(k);
  for(const n of ['TestResearchCompactArchiveLease','TestResearchCompactWriterProgress',
    'TestResearchCompactArchiveIsolation','TestResearchLocalCompactedPair',
    'TestResearchCompactProcessCuts/compact-before-authority','TestResearchCompactProcessCuts/compact-after-authority']){
    assert.ok(log.includes('--- PASS: '+n+' ('),n);
  }
}
const supply=[['capture',240],['recall',600],['audit',72]];
function expectedOffer(op,block,j,burst){
  const at=block*6e9;
  if(op==='audit')return at+Math.floor(j/3)*250e6+3e6;
  if(op==='capture')return at+(burst?Math.floor(j/4)*100+j%4*2:j*25)*1e6;
  return at+((burst?Math.floor(j/10)*100+j%10*2:j*10)+1)*1e6;
}
function parse(k){
  const tag='PART_LOAD ',rows=read(k).split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
  const out={};
  for(const r of rows){
    const id=r.arrival+'/'+r.seed, arm=r.maintenance, comp=arm.includes('-compact');
    for(const [op,n] of supply)for(const [i,x] of r[op].entries()){
      const block=Math.floor(i/n),j=i%n;
      const burst=r.arrival==='burst'||(block+(r.seed===786433?1:0))%2===1;
      assert.equal(x.offer,expectedOffer(op,block,j,burst),op);
    }
    const work=r.compaction??[], successes=work.filter(w=>w.Status==='published');
    assert.equal(work.length+r.compaction_drops,comp?Math.floor(r.rotations.length/4):0,'compaction offer accounting');
    let prev=0;
    for(const w of work){
      assert.ok(w.Requested>prev&&w.Requested%4===0&&w.Requested<=r.rotations.length);
      assert.ok(['published','conflict','budget'].includes(w.Status));
      assert.ok(w.Reclaimed>=0&&w.Reclaimed<=4);
      if(w.Status==='published')assert.ok(w.Compact.Inputs===4&&w.Compact.Build>0&&w.Compact.Publish>0);
      prev=w.Requested;
    }
    const before=r.parts_before_drain, after=r.parts_after_drain;
    assert.equal(before.Shape.Frozen,r.rotations.length-3*successes.length);
    assert.equal(after.Shape.Frozen,before.Shape.Frozen);
    assert.equal(before.Shape.Retired,4*successes.length-work.reduce((n,w)=>n+w.Reclaimed,0));
    assert.equal(after.Shape.Retired,before.Shape.Retired-r.drained);
    assert.ok(!before.Shape.Pending&&!after.Shape.Pending&&r.reopen_ns>0&&r.drain_ns>=0);
    assert.equal(before.RootSQLite.Files-after.RootSQLite.Files,r.drained,'root file delta versus reclaimed count');
    assert.ok(before.RootSQLite.Logical>=after.RootSQLite.Logical);
    assert.deepEqual(before.ArchiveFiles,after.ArchiveFiles);
    for(const v of [before,after])assert.equal(v.Archives,(r.backups??[]).filter(b=>b.status==='sealed').length);
    const g=out[id]??={};
    assert.equal(base[k][id][arm].restored===null, !arm.endsWith('-backup'));
    g[arm]={published:successes.length,dropped:r.compaction_drops,work,before,after,
      drained:r.drained,drainNS:r.drain_ns,reopenNS:r.reopen_ns,
      refused:(r.backups??[]).filter(b=>b.status!=='sealed').map(b=>({offer:b.offer,status:b.status})),
      unreferencedRoot:after.RootSQLite.Files-after.Shape.Frozen-after.Shape.Retired-1};
    assert.ok(g[arm].unreferencedRoot>=0);
  }
  return out;
}
console.log(JSON.stringify({...base,inventory:{ordinary:parse('ordinary'),race:parse('race')}},null,2));
