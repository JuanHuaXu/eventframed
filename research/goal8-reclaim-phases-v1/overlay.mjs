import { readFileSync, writeFileSync } from 'node:fs';
const dir = 'internal/store/libravdbstore/';
function edit(file, edits) {
  const path = dir + file;
  let src = readFileSync(path, 'utf8');
  for (const [from, to] of edits) {
    if (src.split(from).length !== 2) throw new Error(`Nonunique anchor in ${file}: ${from}`);
    src = src.replace(from, to);
  }
  writeFileSync(path, src);
}

const path = dir + 'research_reclaim_pair.go';
const src = readFileSync(path, 'utf8');
const end = src.indexOf('// Only the private append store');
if (end < 0) throw new Error('Missing end of labReclaimPair');
let body = src.slice(0, end);
for (const [from, to] of [
  [' "errors"', ' "errors"\n "fmt"\n "os"'],
  ['rev int)error{', 'rev int)(retErr error){'],
  [' o.mu.Lock()\n defer o.mu.Unlock()', ` var profile [7]time.Duration
 var native [8]time.Duration
 started := time.Time{}
 next := started
 mark := func(i int) {
  if !started.IsZero() {
   now := time.Now()
   profile[i] = now.Sub(next)
   next = now
  }
 }
 mode := "error"
 if labProfileReclaim {
  started = time.Now()
  next = started
  defer func() {
   // The unlock is deferred later and therefore runs before this write.
   if errors.Is(retErr, errLabAppendPinned) { mode = "pinned" }
   if retErr != nil && mode != "pinned" { mode = "error" }
   fmt.Fprintf(os.Stderr, "LAB_RECLAIM_PHASE %d %s %d %d %d %d %d %d %d\\n",
    started.UnixNano(), mode, profile[0].Nanoseconds(), profile[1].Nanoseconds(),
    profile[2].Nanoseconds(), profile[3].Nanoseconds(), profile[4].Nanoseconds(),
    profile[5].Nanoseconds(), profile[6].Nanoseconds())
   if mode == "deleted" {
    fmt.Fprintf(os.Stderr, "LAB_RECLAIM_NATIVE %d %d %d %d %d %d %d %d %d\\n",
     started.UnixNano(), native[0].Nanoseconds(), native[1].Nanoseconds(), native[2].Nanoseconds(),
     native[3].Nanoseconds(), native[4].Nanoseconds(), native[5].Nanoseconds(),
     native[6].Nanoseconds(), native[7].Nanoseconds())
   }
  }()
 }
 o.mu.Lock()
 defer o.mu.Unlock()
 mark(0)`],
  ['if o.pins[id]>0{return errLabAppendPinned}', 'if o.pins[id]>0{mark(1);return errLabAppendPinned}'],
  [' image,err:=o.immutable(ctx,key)', ' mark(1)\n image,err:=o.immutable(ctx,key)'],
  [' present:=0', ' mark(2)\n present:=0'],
  [' if present!=0&&present!=len(ids)', ' mark(3)\n if present!=0&&present!=len(ids)'],
  ['  return nil\n }\n if present==len(ids)', '  mode="retired"\n  return nil\n }\n if present==len(ids)'],
  ['  if hook,_:=ctx.Value', '  mark(4)\n  if hook,_:=ctx.Value'],
  ['  if err:=o.lane.labDeleteAppendPair(ctx,ids);', `  deleteCtx := ctx
  if labProfileReclaim {
   deleteCtx = libra.LabWithTxTiming(ctx, func(label string, d time.Duration) {
    switch label {
    case "collection-lock": native[1] += d
    case "transaction-state": native[2] += d
    case "storage-prepare": native[3] += d
    case "index-delta": native[4] += d
    case "index-rebuild": native[5] += d
    case "storage-commit", "exact-storage-commit": native[6] += d
    case "publish-and-cleanup": native[7] += d
    }
   })
   deleteCtx = context.WithValue(deleteCtx, labProfileReclaimKey{}, &native[0])
  }
  if err:=o.lane.labDeleteAppendPair(deleteCtx,ids);`],
  [' tx,err:=o.l.side.BeginTx', ' mark(5)\n tx,err:=o.l.side.BeginTx'],
  [' return tx.Commit()', ` err=tx.Commit()
 mark(6)
 if present==0 { mode="marker-only" } else { mode="deleted" }
 return err`],
]) {
  if (body.split(from).length !== 2) throw new Error(`Nonunique reclaim anchor: ${from}`);
  body = body.replace(from, to);
}
writeFileSync(path, body + 'var labProfileReclaim = os.Getenv("EF_LAB_RECLAIM_PROFILE") == "1"\ntype labProfileReclaimKey struct{}\n\n' + src.slice(end));
edit('research_reclaim_pair.go', [
  [' updates,_,err:=s.agencyDeletionUpdates(ctx,"a",ids,time.Now().UTC())',
   ` started := time.Time{}
 elapsed, _ := ctx.Value(labProfileReclaimKey{}).(*time.Duration)
 if elapsed != nil { started = time.Now() }
 updates,_,err:=s.agencyDeletionUpdates(ctx,"a",ids,time.Now().UTC())
 if elapsed != nil { *elapsed = time.Since(started) }`],
]);
edit('research_placement_restart_load_test.go', [
  ['"EF_LAB_AUDIT_AGE=1")', '"EF_LAB_AUDIT_AGE=1","EF_LAB_RECLAIM_PROFILE=1")'],
  ['||strings.HasPrefix(line,"LAB_VIEW_MEMO ")', '||strings.HasPrefix(line,"LAB_VIEW_MEMO ")||(child==owner&&(strings.HasPrefix(line,"LAB_RECLAIM_PHASE ")||strings.HasPrefix(line,"LAB_RECLAIM_NATIVE ")))'],
]);
