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
 ['Slots chan struct{}','Slots chan struct{}\n Offers atomic.Uint64'],
 ['func (queue *backgroundFuzzQueue) Enqueue(job backgroundFuzzJob) bool {',
  'func (queue *backgroundFuzzQueue) Enqueue(job backgroundFuzzJob) bool {\n if budget:=queue.policy.LabAdmission;budget!=nil{budget.Offers.Add(1)}'],
]);
const dir='internal/store/libravdbstore/research_archive_';
edit(dir+'handler_test.go',[
 ['type archiveHTTP struct{','type archiveHTTP struct{\n auditAdmission *service.LabAuditAdmission'],
 ['cfg:=service.Config{DefaultRecallK:8',
  'switch os.Getenv("EF_ARCHIVE_AUDIT_CAP"){\n case "1":h.auditAdmission=&service.LabAuditAdmission{Slots:make(chan struct{},1)}\n case "2":h.auditAdmission=&service.LabAuditAdmission{Slots:make(chan struct{},2)}\n default:h.auditAdmission=&service.LabAuditAdmission{Slots:make(chan struct{},16)}\n }\n cfg:=service.Config{DefaultRecallK:8'],
 ['BackgroundFuzz:service.BackgroundFuzzPolicy{Enabled:true',
  'BackgroundFuzz:service.BackgroundFuzzPolicy{LabAdmission:h.auditAdmission,Enabled:true'],
]);
const A='"exact16-50"',B='"exact1-50"',C='"exact2-50"';
edit(dir+'handler_load_test.go',[
 ['[]string{"exact20-50","exact12-50","exactexp-50","exact12-50","exactexp-50","exact20-50","exactexp-50","exact20-50","exact12-50"}',
  '[]string{'+[A,B,C,B,C,A,C,A,B].join(',')+'}'],
 ['"2411","2441","2473"}[i/3]','"2521","2543","2579"}[i/3]'],
 ['auditHydrate:="native"','auditHydrate:="native";auditCap:="16"'],
 ['if policy!="exact20"{pace="12"};if policy=="exactexp"{expiry="1"};recallRate="200"',
  'pace="12";expiry="1";recallRate="200";auditCap=strings.TrimPrefix(policy,"exact")'],
 ['"EF_ARCHIVE_AUDIT_EXPIRY="+expiry,','"EF_ARCHIVE_AUDIT_EXPIRY="+expiry,"EF_ARCHIVE_AUDIT_CAP="+auditCap,'],
 ['AuditHydrate,AuditPace,AuditSchedule,AuditExpiry string',
  'AuditHydrate,AuditPace,AuditSchedule,AuditExpiry string\n AuditSlotLimit,AuditSlotPeak,AuditSlotLeft int\n AuditSlotRefused,AuditOffers uint64'],
 ['r.PeakPaths=h.a.peakPaths',
  'r.PeakPaths=h.a.peakPaths\n b:=h.auditAdmission;r.AuditSlotLimit=cap(b.Slots);r.AuditSlotPeak=int(b.Peak.Load());r.AuditSlotRefused=uint64(b.Refused.Load());r.AuditOffers=b.Offers.Load()\n deadline:=time.Now().Add(200*time.Millisecond);for len(b.Slots)>0&&time.Now().Before(deadline){time.Sleep(time.Millisecond)};r.AuditSlotLeft=len(b.Slots)'],
]);
