import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const here=fileURLToPath(new URL('.',import.meta.url));
const dir=process.argv[2]??here;
const prior=process.argv[3]??join(here,'../goal8-compaction-paired-load-v1/score.mjs');
const base=process.argv[4]??join(here,'../goal8-capture-group-paired-load-v1/score.mjs');
let source=readFileSync(prior,'utf8');
function one(a,b){
  assert.equal(source.split(a).length,2,a);
  source=source.replace(a,()=>b);
}
one("const arms=['group','group-direct-backup','group-compact','group-compact-backup']",
    "const arms=['group-late-backup','group-early-backup','group-fixed-backup','group-high','group-high-backup']");
one("batchReference=g[arm.endsWith('-backup')?'group-direct-backup':'group']",
    "batchReference=g[arm==='group-high-backup'?'group-fixed-backup':arm==='group-early-backup'?'group-late-backup':arm]");
one("const noBackup=g[arm.startsWith('group-compact')?'group-compact':'group'];",
    "const noBackup=g[arm==='group-high-backup'?'group-high':arm];");
one('vsRotationOnly:noninferior(batchReference)','vsMatchedControl:noninferior(batchReference)');
assert.equal(source.split('PART_LOAD ').length,3);
source=source.replaceAll('PART_LOAD ','WATER_LOAD ');
one("comp=arm.includes('-compact')","comp=arm.includes('-high')||arm==='group-fixed-backup'");
one("comp?Math.floor(r.rotations.length/4):0","comp?r.compaction_requests:0");
one("w.Requested>prev&&w.Requested%4===0&&w.Requested<=r.rotations.length",
    "w.Requested>prev&&(arm!=='group-fixed-backup'||w.Requested%4===0)&&w.Requested<=r.rotations.length");
one("['published','conflict','budget'].includes(w.Status)","['published','conflict','budget','below-watermark'].includes(w.Status)");
const result=JSON.parse(execFileSync(process.execPath,['--input-type=module','-',dir,base],
  {input:source,encoding:'utf8'}));
// The inherited scorer uses self-comparisons for controls to share its
// parser. Do not report those checks as passed comparisons.
for(const arms of Object.values(result.gates)){
  for(const [arm,g] of Object.entries(arms)){
    if(arm==='group-high-backup')continue;
    arms[arm]={absolute:g.absolute,
      ...(arm==='group-early-backup'?{vsLateRefusal:g.vsMatchedControl}:{})};
  }
}
function read(k){
  const f=join(dir,k+'.txt');
  try{return readFileSync(f,'utf8');}
  catch(e){if(e.code!=='ENOENT')throw e;return gunzipSync(readFileSync(f+'.gz')).toString('utf8');}
}
for(const k of ['control','control-race']){
  assert.ok(read(k).includes('--- PASS: TestResearchEarlyPartBudget ('));
}
function extra(name){
  const tag='WATER_LOAD ',groups={};
  for(const l of read(name).split('\n').filter(l=>l.startsWith(tag))){
    const r=JSON.parse(l.slice(tag.length)), arm=r.maintenance, id=r.arrival+'/'+r.seed;
    const high=arm.includes('-high'), fixed=arm==='group-fixed-backup';
    const backups=r.backups??[], early=backups.filter(b=>b.part_early);
    if(arm==='group-late-backup')assert.equal(early.length,0);
    for(const b of early){
      assert.ok(b.status==='oversize'&&b.clean);
      assert.ok(!b.staged&&!b.staged_bytes&&!b.restore_ns,'early refusal reached a copied stage');
    }
    const refused=backups.filter(b=>b.status!=='sealed');
    const work=r.compaction??[];
    if(fixed)assert.equal(r.compaction_requests,Math.floor(r.rotations.length/4));
    else if(!high)assert.equal(r.compaction_requests,0);
    else assert.ok(r.compaction_requests<=r.rotations.length);
    let overlapNS=0, prev=0;
    for(const w of work){
      assert.ok(w.Begin>=prev&&w.End>=w.Begin);
      prev=w.End;
      if(high){
        if(w.Status==='below-watermark')assert.ok(w.Frozen<27);
        else assert.ok(w.Frozen>=27,'merge began below the watermark');
      }else assert.notEqual(w.Status,'below-watermark');
      for(const b of backups)overlapNS+=Math.max(0,Math.min(w.End,b.done)-Math.max(w.Begin,b.began));
    }
    const g=groups[id]??={};
    g[arm]={requests:r.compaction_requests,submissions:r.compaction_requests-r.compaction_drops,
      early:early.length,refused:refused.map(b=>({offer:b.offer,status:b.status,early:!!b.part_early,
        heldNS:b.hold_ns??0,elapsedNS:b.done-b.began})),
      overlapNS,buildNS:work.reduce((n,w)=>n+w.Compact.Build,0)};
  }
  return groups;
}
console.log(JSON.stringify({...result,watermark:{ordinary:extra('ordinary'),race:extra('race')}},null,2));
