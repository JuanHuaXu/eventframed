import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const path='internal/store/libravdbstore/research_archive_handler_load_test.go';
let s=readFileSync(path,'utf8');
const orders=[
 ['native20','receipt20','receipt12','native12'],
 ['receipt20','native12','native20','receipt12'],
 ['native12','receipt12','receipt20','native20'],
 ['receipt12','native20','native12','receipt20'],
];
const modes=orders.flatMap((order,i)=>order.map(arm=>arm+(i<2?'-25':'-50')));
for(const [a,b] of [
 ['[]string{"fifo-25","receipt-25","receipt-25","fifo-25","fifo-50","receipt-50","receipt-50","fifo-50"}',
  '[]string{'+modes.map(x=>JSON.stringify(x)).join(',')+'}'],
 ['"241","277","313","349"}[i/2]','"367","401","443","479"}[i/4]'],
 ['if policy=="receipt"{auditHydrate="receipt"}',
  'if strings.HasPrefix(policy,"receipt"){auditHydrate="receipt"};if strings.HasSuffix(policy,"12"){pace="12"}'],
 ['AuditReceiptHits,AuditReceiptFallback uint64','AuditReceiptHits,AuditReceiptFallback uint64\n AuditHydrate,AuditPace,AuditSchedule string'],
 ['r.AuditReceiptHits,r.AuditReceiptFallback=auditReceiptHits.Load(),auditReceiptFallback.Load()',
  'r.AuditReceiptHits,r.AuditReceiptFallback=auditReceiptHits.Load(),auditReceiptFallback.Load()\n r.AuditHydrate,r.AuditPace,r.AuditSchedule=os.Getenv("EF_ARCHIVE_AUDIT_HYDRATE"),os.Getenv("EF_ARCHIVE_AUDIT_PACE"),os.Getenv("EF_ARCHIVE_OFFER_SCHEDULE")'],
]){
 assert.equal(s.split(a).length,2,a);
 s=s.replace(a,()=>b);
}
writeFileSync(path,s);
