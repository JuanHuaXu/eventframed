import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

assert.equal(process.platform,'darwin','this outcome runner prices macOS date semantics');
const dir=process.argv[2];
const plan=readFileSync(join(dir,'plan.txt'),'utf8');
assert.match(plan,/--- PASS: TestLabCivilPlan/);
const sha=plan.match(/^CIVIL_ARCHIVE_SHA256 ([a-f0-9]{64})$/m)?.[1];
assert(sha);
const stock=plan.split('\n').filter(s=>s.startsWith('CIVIL_PLAN ')).map(s=>JSON.parse(s.slice(11)));
assert.equal(stock.length,1152);
const zoneDir=realpathSync('/usr/share/zoneinfo');
const manifest={planSha256:createHash('sha256').update(plan).digest('hex'),archiveSha256:sha,
  hostZoneinfoVersion:readFileSync(join(zoneDir,'+VERSION'),'utf8').trim(),offers:stock.length};
writeFileSync(join(dir,'frozen.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
const labels=[];
for(const r of stock){
  assert.match(r.Zone,/^[A-Za-z_]+\/[A-Za-z_]+$/);
  assert(Number.isSafeInteger(r.Unix));
  const start=process.hrtime.bigint();
  const val=execFileSync('/bin/date',['-r',String(r.Unix),'+%z'],{
    env:{TZ:r.Zone,LC_ALL:'C',PATH:'/bin:/usr/bin'},encoding:'utf8',timeout:3000,
  }).trim();
  const time=Number(process.hrtime.bigint()-start);
  const f=val.match(/^([+-])(\d\d)(\d\d)$/);
  assert(f&&+f[2]<=23&&+f[3]<=59,r.Zone+' offset malformed');
  labels.push({Zone:r.Zone,Unix:r.Unix,Offset:(f[1]==='-'?-1:1)*(+f[2]*3600 + +f[3]*60),ProcessNS:time});
}
writeFileSync(join(dir,'labels.json'),JSON.stringify(labels)+'\n',{flag:'wx'});
