import assert from 'node:assert/strict';
import {existsSync,readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const hash=/^[0-9a-f]{64}$/;
const fields=['Frontier','Packed','Packet','Receipt','Target'];
export function compare(a,b){
  assert.equal(a.length,b.length);
  const equal=Object.fromEntries(fields.map(k=>[k,0]));
  for(let i=0;i<a.length;i++){
    assert.equal(a[i].Query,b[i].Query);
    assert.equal(a[i].Canonical,b[i].Canonical);
    for(const k of fields)equal[k]+=Number(a[i][k]===b[i][k]);
  }
  return {pairs:a.length,equal,
    targets:[a.filter(p=>p.Target).length,b.filter(p=>p.Target).length]};
}

export function fixtureRows(log){
  assert.match(log,/--- PASS: TestLabFrozenJournalParity/);
  assert.match(log,/\nPASS\n/);
  const p='FROZEN_JOURNAL_PARITY ';
  return log.split('\n').filter(l=>l.startsWith(p)).map(l=>JSON.parse(l.slice(p.length)));
}

export function summarize(log,build){
  const rows=fixtureRows(log);
  assert.equal(rows.length,12);
  const base=rows.find(r=>r.Prefix===0).Snapshot.posterior_version;
  assert(Number.isSafeInteger(base)&&base>=0);
  const comparisons=[];
  for(const prefix of [0,4,12]){
    const indexed=new Map();
    const group=rows.filter(r=>r.Prefix===prefix);
    assert.equal(group.length,4);
    for(const r of group){
      assert(['Native','SQLite'].includes(r.Backend)&&typeof r.Reverse==='boolean');
      const key=r.Backend+'/'+Number(r.Reverse);
      assert(!indexed.has(key));
      indexed.set(key,r);
      assert.deepEqual(r.Snapshot,group[0].Snapshot);
      assert.equal(r.Snapshot.posterior_version,base+prefix);
      assert.equal(r.Posterior,group[0].Posterior);
      assert.match(r.Posterior,hash);
      assert.equal(r.Anchor,group[0].Anchor);
      assert.equal(r.Probes.length,32);
      for(const [i,q] of r.Probes.entries()){
        assert.equal(q.Canonical,i>=16);
        assert.equal(q.Pass,Math.floor((i%16)/8));
        assert.equal(q.Query,i%8);
        for(const k of fields.slice(0,4))assert.match(q[k],hash);
        assert.equal(typeof q.Target,'boolean');
      }
    }
    const probes=(key,canonical)=>indexed.get(key).Probes.filter(p=>p.Canonical===canonical);
    for(const canonical of [false,true]){
      for(const [label,k1,k2] of [
        ['backend-forward','Native/0','SQLite/0'],['backend-reverse','Native/1','SQLite/1'],
        ['order-native','Native/0','Native/1'],['order-sqlite','SQLite/0','SQLite/1'],
      ]) comparisons.push({build,prefix,canonical,label,...compare(probes(k1,canonical),probes(k2,canonical))});
      for(const key of indexed.keys()){
        const p=probes(key,canonical);
        comparisons.push({build,prefix,canonical,label:'repeat-'+key,...compare(p.slice(0,8),p.slice(8))});
      }
    }
  }
  return comparisons;
}

export function readLog(dir,build){
  const p=join(dir,build+'.txt');
  return existsSync(p)?readFileSync(p,'utf8'):gunzipSync(readFileSync(p+'.gz')).toString();
}

if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))){
  const dir=process.argv[2]??'.';
  assert.match(readLog(dir,'binding'),/--- PASS: TestLabSplitJournalBoundReceipt/);
  const comparisons=['ordinary','race'].flatMap(build=>summarize(readLog(dir,build),build));
  console.log(JSON.stringify({comparisons},null,2));
}
