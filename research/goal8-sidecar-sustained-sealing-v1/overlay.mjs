import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file=process.argv[2];
let s=readFileSync(file,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('415091,710933','669241,905417');
one('seed==710933','seed==905417');
one('"none","immediate","timer","quiet"', '"none","timer","quiet","fallback"');
one('make([]observation, 80)','make([]observation, 240)');
one('make([]observation, 200)','make([]observation, 600)');
one('make([]observation, 24)','make([]observation, 72)');
one('context.WithTimeout(context.Background(), 15*time.Second)\n\tdefer cancel()\n\tf := setupJournal',
    'context.WithTimeout(context.Background(), 30*time.Second)\n\tdefer cancel()\n\tf := setupJournal');
const a=s.indexOf(' var backup bk\n');
const e=s.indexOf(' producers.Wait()',a);
assert.ok(a>=0&&e>a);
s=s.slice(0,a)+`
 type attempt struct {
  bk
  Offer int64 \`json:"offer"\`
  Bytes int64 \`json:"staged_bytes"\`
  Forced bool \`json:"forced"\`
  Clean bool \`json:"clean"\`
  Err string \`json:"err,omitempty"\`
  bundle string
 }
 var backups []attempt
 var maint sync.WaitGroup
 if backupMode!="none"{
  offers:=[]time.Duration{805,1205,2405,2805,4005,4405}
  backups=make([]attempt,len(offers))
  maint.Add(1)
  go func(){
   defer maint.Done()
   for i,delta:=range offers{
    off:=delta*time.Millisecond
    at:=origin.Add(off)
    time.Sleep(time.Until(at))
    b:=&backups[i]
    b.Offer=off.Nanoseconds()
    b.Began=clock()
    if !lane.tryReserve(){
     b.Status="busy"
     b.Clean=true
     b.Done=clock()
     continue
    }
    b.bundle=filepath.Join(filepath.Dir(f.cfg.Path),fmt.Sprintf("timed-bundle-%d",i))
    maint.Add(1)
    go func(){
     defer maint.Done()
     defer lane.release()
     held,err:=f.db.ResearchClonePairWait(ctx,b.bundle,func()error{
      b.Staged=clock()
      n,err:=stagedBytes(b.bundle)
      if err!=nil{return err}
      b.Bytes=n
      if n>stageBudget{return errStageTooLarge}
      budget,cancel:=context.WithDeadline(ctx,at.Add(1400*time.Millisecond))
      defer cancel()
      switch backupMode{
      case "quiet": err=lane.waitQuiet(budget,24*time.Millisecond)
      case "timer": err=waitSealTimer(budget,at.Add(65*time.Millisecond))
      case "fallback":
       soft,stop:=context.WithDeadline(budget,at.Add(280*time.Millisecond))
       err=lane.waitQuiet(soft,24*time.Millisecond)
       stop()
       if errors.Is(err,context.DeadlineExceeded)&&budget.Err()==nil{b.Forced=true;err=nil}
      default: panic("unknown seal policy")
      }
      if err!=nil{return err}
      if err=budget.Err();err!=nil{return err}
      pending,age:=lane.state()
      b.SealPending=pending
      b.SealIdle=int64(age)
      b.Seal=clock()
      return nil
     })
     b.Held=int64(held)
     switch{
     case err==nil: b.Status="sealed"
     case errors.Is(err,context.DeadlineExceeded): b.Status="expired"
     case errors.Is(err,errStageTooLarge): b.Status="oversize"
     default: b.Status="error";b.Err=err.Error()
     }
     if b.Status=="expired"||b.Status=="oversize"{
      if err=removeUnsealed(b.bundle);err!=nil{b.Err=err.Error()}else{b.Clean=true}
     }
     b.Done=clock()
    }()
   }
  }()
 }
`+s.slice(e);
const p=s.indexOf(' backup.Status="not-offered"',a);
const q=s.indexOf('if n,err:=f.view.Leases(ctx)',p);
assert.ok(p>=0&&q>p);
s=s.slice(0,p)+` for _,b:=range backups{
  if b.Err!=""{t.Fatalf("backup %s: %s",b.Status,b.Err)}
  if b.Status!="sealed"&&!b.Clean{t.Fatal("failed stage was not cleaned")}
  if b.Status=="expired"||b.Status=="oversize"{
   if _,err:=os.Lstat(b.bundle);!errors.Is(err,os.ErrNotExist){t.Fatalf("unsealed stage remains: %v",err)}
  }
 }
 `+s.slice(q);
one(' if backup.Status=="sealed"{', ' for i:=range backups{\n backup:=&backups[i]\n if backup.Status!="sealed"{continue}\n func(){\n bundle:=backup.bundle');
one('}\n buf, e := json.Marshal(map[string]any{"maintenance":backupMode,"backup":backup,',
    '}()\n }\n buf, e := json.Marshal(map[string]any{"maintenance":backupMode,"backups":backups,');
one('filepath.Join(filepath.Dir(f.cfg.Path),"restored")',
    'filepath.Join(filepath.Dir(f.cfg.Path),fmt.Sprintf("restored-%d",i))');
one('SEAL_LANE %s','REPEATED_SEALS %s');
writeFileSync(file,s);
