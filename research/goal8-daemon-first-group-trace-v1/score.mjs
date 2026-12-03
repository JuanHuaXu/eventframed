import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';

const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
const base=fileURLToPath(new URL('../goal8-daemon-native-checkpoint-v1/score.mjs',import.meta.url));
let raw;
try{raw=readFileSync(join(dir,'contract.txt'),'utf8');}
catch(e){if(e.code!=='ENOENT')throw e;raw=gunzipSync(readFileSync(join(dir,'contract.txt.gz'))).toString();}
const tag='DAEMON_WAVE ';
const names=['capture_enter','capture_submit','capture_queued','capture_pickup','capture_store_locked','group_tx_begin',
  'tx_state_begin','tx_index_prepare','tx_index_build','tx_storage_begin','wal_append_begin','wal_append_end','wal_sync_end',
  'auto_checkpoint_begin','auto_checkpoint_end','tx_storage_durable','tx_publish_end','group_tx_end',
  'group_publish','capture_reply','capture_durable'];
const nn=n=>Number.isSafeInteger(n)&&n>=0;
const captures={};
const projection=raw.split('\n').map(l=>{
  if(!l.startsWith(tag))return l;
  const r=JSON.parse(l.slice(tag.length));
  if(!r.BootStages)return l;
  const m=r.BootStages;
  assert.ok(names.every((k,i)=>nn(m[k])&&(i===0||m[k]>=m[names[i-1]])),'first Capture trace chronology');
  const ns=(a,b)=>m[b]-m[a];
  const parts={
    handler:ns('capture_enter','capture_durable'),
    prepare:ns('capture_enter','capture_queued'),
    queued:ns('capture_queued','capture_pickup'),
    storeFence:ns('capture_pickup','capture_store_locked'),
    groupPrepare:ns('capture_store_locked','group_tx_begin'),
    transaction:ns('group_tx_begin','group_tx_end'),
    txEntryAndLocks:ns('group_tx_begin','tx_state_begin'),
    txState:ns('tx_state_begin','tx_index_prepare'),
    indexDelta:ns('tx_index_prepare','tx_index_build'),
    fallbackIndexes:ns('tx_index_build','tx_storage_begin'),
    storage:ns('tx_storage_begin','tx_storage_durable'),
    walAppend:ns('wal_append_begin','wal_append_end'),
    walSync:ns('wal_append_end','wal_sync_end'),
    automaticCheckpointCall:ns('auto_checkpoint_begin','auto_checkpoint_end'),
    nativePublish:ns('tx_storage_durable','group_tx_end'),
    groupPublish:ns('group_tx_end','group_publish'),
    reply:ns('group_publish','capture_durable')
  };
  assert.equal(parts.handler,parts.prepare+parts.queued+parts.storeFence+parts.groupPrepare+parts.transaction+parts.groupPublish+parts.reply);
  assert.equal(parts.transaction,parts.txEntryAndLocks+parts.txState+parts.indexDelta+parts.fallbackIndexes+parts.storage+parts.nativePublish);
  assert.ok(parts.walAppend+parts.walSync+parts.automaticCheckpointCall<=parts.storage);
  (captures[r.Seed]??={})[r.Policy]=parts;
  for(const k of names.slice(1,-1))delete m[k];
  return tag+JSON.stringify(r);
}).join('\n');
const scratch=mkdtempSync(join(tmpdir(),'ef-first-group-project-'));
try{
  writeFileSync(join(scratch,'contract.txt'),projection);
  for(const f of ['checkpoint-controls.txt','graph-controls.txt','controls.txt'])writeFileSync(join(scratch,f),readFileSync(join(dir,f)));
  const result=spawnSync(process.execPath,[base,scratch],{encoding:'utf8',maxBuffer:8*1024*1024});
  if(result.status!==0)throw Error(result.stderr||'checkpoint scorer did not run');
  const summary=JSON.parse(result.stdout);
  assert.equal(Object.values(captures).reduce((n,z)=>n+Object.keys(z).length,0),4);
  console.log(JSON.stringify({...summary,captures},null,2));
}finally{rmSync(scratch,{recursive:true});}
