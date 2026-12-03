import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
function read(file){
  const raw=readFileSync(join(dir,file),'utf8');
  for(const q of ['TestReservationCuts','TestRefuseUnreservedAndMissing','TestPairedBackup','TestPairedBackupCuts'])assert.ok(raw.includes('--- PASS: '+q));
  assert.match(raw,/^PAIR_INIT legacy fail-closed-unrecoverable$/m);
  const taps=[...raw.matchAll(/^PAIR_INIT ([\w-]+) recovered (\d+)$/gm)];
  assert.equal(taps.length,6);
  const recovered=Object.fromEntries(taps.map(([,k,v])=>[k,Number(v)]));
  assert.deepEqual(Object.keys(recovered),['reserved','schema-tx','staged','linked','installed','activated']);
  for(const t of Object.values(recovered))assert.ok(Number.isInteger(t)&&t>0);
  const cuts=[...raw.matchAll(/^PAIR_CUT (backup-\w+) (refused|restored)$/gm)];
  assert.deepEqual(cuts.map(m=>m.slice(1)),[
    ['backup-corpus','refused'],['backup-copied','refused'],['backup-committed','restored'],
  ]);
  const bench=raw.match(/^PAIR_BACKUP (\d+) (\d+) (\d+)$/m);
  assert.ok(bench);
  const [,backup,restore,unheld]=bench.map(Number);
  assert.ok(backup>=1e7&&restore>0&&unheld>0);
  return {legacy:'fail-closed-unrecoverable',recovered,cuts:cuts.map(q=>q.slice(1)),
    fencedBackupNS:backup,restoreNS:restore,unheldBackupNS:unheld};
}
console.log(JSON.stringify({ordinary:read('ordinary.txt'),race:read('race.txt')},null,2));
