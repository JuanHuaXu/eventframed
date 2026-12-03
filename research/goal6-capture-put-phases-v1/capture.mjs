import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2],code=readFileSync(path,'utf8');
const start=code.indexOf('\nfunc (s *Store) Put('),end=code.indexOf('\nfunc (s *Store) PutComposition(');
assert(start>=0&&end>start);
let fn=code.slice(start,end);
function one(a,b){assert.equal(fn.split(a).length,2,a);fn=fn.replace(a,b);}
const mark='s.labPutMark(&stages)';
one('defer s.labOwnerUnlock("Put",false,ownerAsked,ownerAcquired)',
  'var stages labPutMarks\n\tdefer s.labCaptureUnlock(ownerAsked,ownerAcquired,&stages)');
for(const line of ['defer s.eventMu.Unlock()','payload, err := encodeStoredEvent(event)','next := s.snapshot',
  'err = s.db.WithTx(ctx, func(tx libra.Tx) error {','recordIngestMotion(s.ingestMotion, next.RuntimeVersion, event.AvailableAt)']){
  if(line.startsWith('defer')||line.startsWith('recordIngestMotion'))one(line,line+'\n\t'+mark);
  else if(line.startsWith('err = s.db.WithTx'))one(line,mark+'\n\t'+line+'\n\t\t'+mark+'\n\t\tdefer s.labPutMark(&stages)');
  else one(line,mark+'\n\t'+line);
}
one('\t})\n\tif err != nil {','\t})\n\t'+mark+'\n\tif err != nil {');
writeFileSync(path,code.slice(0,start)+fn+code.slice(end));
