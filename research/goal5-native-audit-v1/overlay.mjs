import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const path='internal/store/libravdbstore/research_archive_handler_load_test.go';
let s=readFileSync(path,'utf8');
const A='"exact20-50"',B='"exact12-50"',C='"exactexp-50"';
for(const [a,b] of [
 ['[]string{"native20-50","exact20-50","exact20-50","native20-50"}',
  '[]string{'+[A,B,C,B,C,A,C,A,B].join(',')+'}'],
 ['"2237","2269"}[i/2]','"2411","2441","2473"}[i/3]'],
 ['if strings.HasSuffix(policy,"12"){pace="12"};if policy=="pressure"{pace="pressure";auditHydrate="receipt"};if i>=2{recallRate="200"}',
  'if policy!="exact20"{pace="12"};if policy=="exactexp"{expiry="1"};recallRate="200"'],
 ['AuditHydrate,AuditPace,AuditSchedule string','AuditHydrate,AuditPace,AuditSchedule,AuditExpiry string'],
 ['r.ExactKeys,r.ExactRanks=service.LabNativeExactServiceCounts()',
  'r.ExactKeys,r.ExactRanks=service.LabNativeExactServiceCounts();r.AuditExpiry=os.Getenv("EF_ARCHIVE_AUDIT_EXPIRY")'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
writeFileSync(path,s);
