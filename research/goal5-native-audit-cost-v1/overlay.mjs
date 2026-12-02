import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,changes){
 let s=readFileSync(path,'utf8');
 for(const [a,b] of changes){
  assert.equal(s.split(a).length,2,path+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(path,s);
}
edit('internal/service/background_fuzz.go',[
 ['Offers atomic.Uint64','Offers, Eligible atomic.Uint64'],
 ['func (s *Service) nominateBackgroundFuzz(',
  'var labArchiveAuditCut=auditOS.Getenv("EF_ARCHIVE_AUDIT_CUT")\n\nfunc (s *Service) nominateBackgroundFuzz('],
 ['limit := min(len(candidates), queue.policy.MaxEvents)',
  'if budget:=queue.policy.LabAdmission;budget!=nil{budget.Eligible.Add(1)}\n if labArchiveAuditCut=="off"{return}\n limit := min(len(candidates), queue.policy.MaxEvents)'],
 ['budget.Offers.Add(1)}','budget.Offers.Add(1)}\n if labArchiveAuditCut=="nominate"{return false}'],
]);
const path='internal/store/libravdbstore/research_archive_handler_load_test.go';
const A='"exactfull-50"',B='"exactnominate-50"',C='"exactoff-50"';
edit(path,[
 ['[]string{"exact16-50","exact1-50","exact2-50","exact1-50","exact2-50","exact16-50","exact2-50","exact16-50","exact1-50"}',
  '[]string{'+[A,B,C,B,C,A,C,A,B].join(',')+'}'],
 ['"2521","2543","2579"}[i/3]','"2609","2621","2657"}[i/3]'],
 ['auditCap:="16"','auditCap:="16";auditCut:="full"'],
 ['pace="12";expiry="1";recallRate="200";auditCap=strings.TrimPrefix(policy,"exact")',
  'pace="12";expiry="1";recallRate="200";auditCap="2";auditCut=strings.TrimPrefix(policy,"exact")'],
 ['"EF_ARCHIVE_AUDIT_CAP="+auditCap,','"EF_ARCHIVE_AUDIT_CAP="+auditCap,"EF_ARCHIVE_AUDIT_CUT="+auditCut,'],
 ['AuditSlotRefused,AuditOffers uint64','AuditSlotRefused,AuditOffers,AuditEligible uint64\n AuditCut string'],
 ['r.AuditOffers=b.Offers.Load()','r.AuditOffers=b.Offers.Load();r.AuditEligible=b.Eligible.Load();r.AuditCut=os.Getenv("EF_ARCHIVE_AUDIT_CUT")'],
]);
