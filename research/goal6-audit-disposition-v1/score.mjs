import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const root=process.argv[2]??'.', phases=['booking-staged','booked','ready','applied','done'];
const cuts=[],controls=[];
function read(build){
  const path=join(root,build+'.txt');
  return existsSync(path)?readFileSync(path,'utf8'):gunzipSync(readFileSync(path+'.gz')).toString();
}
function passed(log,name){
  const n=log.split('\n').filter(x=>x.trimStart().startsWith('--- PASS: '+name+' (')).length;
  assert.equal(n,1,name);
}
for(const build of ['ordinary','race']){
  const log=read(build);
  assert.match(log,/\nPASS\n/);
  for(const width of [1,8])for(const phase of phases){
    passed(log,'TestLabAuditHandoffCuts/'+width+'/'+phase);
    cuts.push({build,width,phase,passed:true});
  }
  for(const test of ['TestLabAuditHandoffIntegrity','TestLabAuditDispositionFIFO',
    'TestLabAuditDispositionRevocation','TestLabAuditDispositionReceiptFirst']){
    passed(log,test);
    controls.push({build,test,passed:true});
  }
  if(build==='race'){
    for(const test of ['TestLabDurableCrash','TestAuthenticatedEvidenceBoundaries','TestIssuerRotationAndRevocation']){
      passed(log,test);
      controls.push({build,test,passed:true});
    }
  }
}
console.log(JSON.stringify({cuts,controls},null,2));
