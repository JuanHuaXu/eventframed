import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const path='internal/store/libravdbstore/research_archive_handler_load_test.go';
let s=readFileSync(path,'utf8');
const A='"exact3-50"',B='"exact4-50"',C='"exact6-50"';
for(const [a,b] of [
 ['[]string{"exactfull-50","exactnominate-50","exactoff-50","exactnominate-50","exactoff-50","exactfull-50","exactoff-50","exactfull-50","exactnominate-50"}',
  '[]string{'+[A,B,C,B,C,A,C,A,B].join(',')+'}'],
 ['"2609","2621","2657"}[i/3]','"2683","2699","2711"}[i/3]'],
 ['auditCut:="full"','auditCut:="full";recallWidth:="3"'],
 ['auditCut=strings.TrimPrefix(policy,"exact")','recallWidth=strings.TrimPrefix(policy,"exact")'],
 ['"EF_ARCHIVE_AUDIT_CUT="+auditCut,','"EF_ARCHIVE_AUDIT_CUT="+auditCut,"EF_ARCHIVE_RECALL_WIDTH="+recallWidth,'],
 ['AuditCut string','AuditCut string\n RecallWidth int'],
 [' for worker,recallJobs:=range lanes.workers(){',
  ' workers:=lanes.workers();dispatch:=workers[:]\n if setting:=os.Getenv("EF_ARCHIVE_RECALL_WIDTH");setting=="4"||setting=="6"{\n  if mode!="shared"||borrow!=nil||lanes.history!=lanes.live{t.Fatal("width requires one shared queue")}\n  width,_:=strconv.Atoi(setting);dispatch=make([]<-chan handlerLoadOffer,width)\n  for i:=range dispatch{dispatch[i]=lanes.history}\n }\n r.RecallWidth=len(dispatch)\n for worker,recallJobs:=range dispatch{'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
writeFileSync(path,s);
