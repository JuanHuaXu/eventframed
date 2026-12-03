import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function change(path,patches){
  let s=readFileSync(path,'utf8');
  for(const [a,b] of patches){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
  writeFileSync(path,s);
}
const [store,child,cloneTest,handler]=process.argv.slice(2);
change(store, [
 ['func (s *Store) ResearchClonePair(ctx context.Context, out string) (time.Duration, error) {', `
func (s *Store) ResearchClonePair(ctx context.Context, out string) (time.Duration, error) {
 return s.ResearchClonePairWait(ctx,out,nil)
}
func (s *Store) ResearchClonePairWait(ctx context.Context, out string, beforeSeal func()error) (time.Duration,error) {`],
 ['\n\tfor _, name := range []string{pairCorpus, pairSide} {', `
 cut("backup-staged")
 if beforeSeal!=nil{
  if e:=beforeSeal();e!=nil{return held,e}
 }
 for _, name := range []string{pairCorpus, pairSide} {`],
]);
change(child, [['[]string{"backup-corpus", "backup-copied", "backup-committed"}',
  '[]string{"backup-corpus", "backup-staged", "backup-copied", "backup-committed"}']]);
change(cloneTest, [['\tlate := pairPut(t, s, "after")', `
 expired:=filepath.Join(root,"expired")
 if _,err:=s.ResearchClonePairWait(ctx,expired,func()error{return context.DeadlineExceeded});!errors.Is(err,context.DeadlineExceeded){
  t.Fatalf("expired staged clone: %v",err)
 }
 if _,err:=os.Stat(filepath.Join(expired,pairManifest));!errors.Is(err,os.ErrNotExist){
  t.Fatalf("expired clone was sealed: %v",err)
 }
 late := pairPut(t, s, "after")`]]);
change(handler, [
 ['108127,498331','415091,710933'],
 ['if seed==498331{slices.Reverse(order)}', `
   if arrival=="burst"{order=append(order[1:],order[0])}
   if seed==710933{slices.Reverse(order)}`],
 ['"none","fenced","clone"', '"none","immediate","timer","quiet"'],
 ['var workers, producers sync.WaitGroup', 'lane:=sealLane{idleSince:time.Now()}\n var workers, producers sync.WaitGroup'],
 ['r.Done = clock()\n\t\t\t\t\t}\n\t\t\t\t}', 'r.Done = clock()\n\t\t\t\t\t}\n lane.done()\n\t\t\t\t}'],
 ['r.Offer = d.Nanoseconds()', 'lane.offer()\n r.Offer = d.Nanoseconds()'],
 ['r.Status = 429\n\t\t\t\t\tr.Done = clock()', 'r.Status = 429\n\t\t\t\t\tr.Done = clock()\n lane.done()'],
 ['if e!=nil {r.Status=503;r.rows=[2][]string{};r.Spans=nil}', 'if e!=nil {r.Status=503;r.rows=[2][]string{};r.Spans=nil}\n lane.done()'],
 ['r.Offer=offer.Nanoseconds()', 'lane.offer()\n r.Offer=offer.Nanoseconds()'],
 ['default:r.Status=429;r.Done=clock()', 'default:r.Status=429;r.Done=clock();lane.done()'],
 ['  Held int64 `json:"hold_ns"`', `
  Staged int64 \`json:"staged"\`
  Seal int64 \`json:"seal"\`
  SealPending int \`json:"seal_pending"\`
  SealIdle int64 \`json:"seal_idle_ns"\`
  Held int64 \`json:"hold_ns"\``],
 ['   if backupMode=="fenced"{backupErr=f.db.ResearchBackupPair(ctx,bundle)}\n   if backupMode=="clone"{var held time.Duration; held,backupErr=f.db.ResearchClonePair(ctx,bundle); backup.Held=int64(held)}', `
   if !lane.tryReserve(){panic("benchmark exceeded the one-slot admission cap")}
   defer lane.release()
   offeredAt:=origin.Add(805*time.Millisecond)
   var held time.Duration
   held,backupErr=f.db.ResearchClonePairWait(ctx,bundle,func()error{
    backup.Staged=clock()
    budget,cancel:=context.WithDeadline(ctx,offeredAt.Add(1400*time.Millisecond))
    defer cancel()
    var err error
    switch backupMode{
    case "quiet": err=lane.waitQuiet(budget,24*time.Millisecond)
    case "timer": err=waitSealTimer(budget,offeredAt.Add(65*time.Millisecond))
    case "immediate": err=budget.Err()
    default: panic("unknown maintenance mode")
    }
    if err!=nil{return err}
    if err=budget.Err();err!=nil{return err}
    pending,age:=lane.state()
    backup.SealPending=pending
    backup.SealIdle=int64(age)
    backup.Seal=clock()
    return nil
   })
   backup.Held=int64(held)`],
 ['errors.Is(backupErr,libravdbstore.ErrResearchPairChanged)', 'errors.Is(backupErr,context.DeadlineExceeded)'],
 ['backup.Status="stale"', 'backup.Status="expired"'],
 ['CLONED_PAIR %s','SEAL_LANE %s'],
]);
