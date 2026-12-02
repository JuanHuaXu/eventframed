import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,changes){
  let source=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    assert.equal(source.split(a).length,2,path+': '+a);
    source=source.replace(a,b);
  }
  writeFileSync(path,source);
}

edit('internal/service/background_fuzz.go',[
  ['var lastStart time.Time','var lastStart time.Time\n pace:=20*time.Millisecond\n if auditOS.Getenv("EF_ARCHIVE_AUDIT_PACE")=="12"{pace=12*time.Millisecond}'],
  ['time.Since(lastStart) < 20*time.Millisecond','!LabArchiveAuditPaceReady(time.Since(lastStart),pace)'],
]);
const path='internal/service/research_archive_audit_expiry.go';
writeFileSync(path,readFileSync(path,'utf8')+`
func LabArchiveAuditPaceReady(elapsed,interval time.Duration)bool {
 return elapsed>=interval
}
`);
edit('internal/store/libravdbstore/research_archive_handler_load_test.go',[
  ['[]string{"fifo-25","expiry-25","expiry-25","fifo-25","fifo-50","expiry-50","expiry-50","fifo-50"}',
    '[]string{"fifo-25","pace-25","pace-25","fifo-25","fifo-50","pace-50","pace-50","fifo-50"}'],
  ['expiry,schedule:="0","0"','expiry,schedule,pace:="0","0","20"'],
  ['[]string{"17","31","53","79"}','[]string{"103","137","181","229"}'],
  ['if policy=="expiry"{expiry="1"}','if policy=="pace"{pace="12"}'],
  ['"EF_ARCHIVE_AUDIT_EXPIRY="+expiry,','"EF_ARCHIVE_AUDIT_EXPIRY="+expiry,"EF_ARCHIVE_AUDIT_PACE="+pace,'],
  ['func testArchiveAuditExpiry(t *testing.T){',`func testArchiveAuditExpiry(t *testing.T){
   for _,interval:=range []time.Duration{12*time.Millisecond,20*time.Millisecond}{
    if service.LabArchiveAuditPaceReady(interval-time.Nanosecond,interval)||
       !service.LabArchiveAuditPaceReady(interval,interval){t.Fatal("wrong audit pacing boundary")}
   }
  `],
]);
