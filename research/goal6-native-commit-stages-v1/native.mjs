import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(path,start,end,apply){
  const text=readFileSync(path,'utf8');
  const a=text.indexOf(start),b=text.indexOf(end,a+start.length);
  assert(a>=0&&b>a);
  let s=text.slice(a,b);
  apply((from,to)=>{assert.equal(s.split(from).length,2,from);s=s.replace(from,()=>to);});
  writeFileSync(path,text.slice(0,a)+s+text.slice(b));
}
edit(process.argv[2],'func (e *Engine) commitTx(','// CreateCollection creates',one=>{
  one('\te.mu.Lock()\n\tdefer e.mu.Unlock()',
    '\ttrace := storage.LabNativeCaptureFrom(ctx)\n\ttrace.Mark()\n\te.mu.Lock()\n\tdefer e.mu.Unlock()\n\ttrace.Mark()');
  one('written, err := e.appendTransactionLocked(frames)',
    'trace.Mark()\n\twritten, err := e.appendTransactionLocked(frames)\n\ttrace.Mark()');
  one('\te.recordPendingCommitLocked()', '\ttrace.Mark()\n\te.recordPendingCommitLocked()');
  one('return e.maybeCheckpointLocked()', 'trace.Mark()\n\terr = e.maybeCheckpointLocked()\n\ttrace.Mark()\n\treturn err');
});
edit(process.argv[3],'\nfunc (s *Store) Put(','\nfunc (s *Store) PutComposition(',one=>{
  one('\terr = s.db.WithTx(ctx, func(tx libra.Tx) error {',
    '\tif s.labTrace != nil {\n\t\tstages.Native.Zero = s.labTrace.zero\n\t\tctx = libra.LabWithNativeCapture(ctx, &stages.Native)\n\t}\n\terr = s.db.WithTx(ctx, func(tx libra.Tx) error {');
});
