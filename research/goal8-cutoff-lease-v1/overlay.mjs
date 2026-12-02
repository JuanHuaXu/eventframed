import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...pairs){
  const path=dir+file;
  let src=readFileSync(path,'utf8');
  for(const [a,b] of pairs){
    if(src.split(a).length!==2)throw new Error('Nonunique anchor in '+file+': '+a);
    src=src.replace(a,b);
  }
  writeFileSync(path,src);
}
edit('scoped_append_epochs_lab.go',
  ['appendTimes map[string]time.Time\n cutoffReaders map[time.Time]int', 'appendTimes map[string]time.Time\n cutoffReaders map[time.Time]int\n cutoffDropAppend func()'],
  ['r.bindPartsWithCutoffs(s,release,appendRelease,releaseSealed,nil)', 'r.bindPartsWithCutoffs(s,release,appendRelease,releaseSealed,nil,nil)'],
  ['releaseSealed bool, appendTimes map[string]time.Time) bool', 'releaseSealed bool, appendTimes map[string]time.Time, cutoffDropAppend func()) bool'],
  ['appendTimes:appendTimes}', 'appendTimes:appendTimes,cutoffDropAppend:cutoffDropAppend}'],
  ['\t\tif e.refs != 0 {\n\t\t\tr.readerDeferrals++', `		if e.refs != 0 {
            if labCutoffLease && r.dropOffLock && e.cutoffDropAppend!=nil && labCanDropCutoffAppend(e) {
                releaseList=append(releaseList,e.cutoffDropAppend)
                e.cutoffDropAppend=nil
                r.cutoffDrops.Add(1)
            }
			r.readerDeferrals++`],
);
edit('scoped_append_epochs_lab.go',
  ['"sync"', '"sync"\n "sync/atomic"'],
  ['publication                                                     sync.Mutex', 'publication                                                     sync.Mutex\n cutoffDrops atomic.Uint64'],
  ['if !r.bindPartsWithCutoffs(srv, release, early, releaseSealed,w.appendTimes) {', `var cutoffDrop func()
    if labCutoffLease&&cfg.BackgroundFuzz.LabDetach&&len(w.appendTimes)>0 {
        cutoffDrop=dropAppend
    }
    if !r.bindPartsWithCutoffs(srv, release, early, releaseSealed,w.appendTimes,cutoffDrop) {`],
);
// Metadata retained in the retired epoch is immutable. Require complete
// reader accounting and a strict time exclusion for every possible read.
const target=dir+'scoped_append_cutoff_trace_lab.go';
writeFileSync(target,readFileSync(target,'utf8')+`
var labCutoffLease=labCutoffPinTrace&&os.Getenv("EF_LAB_CUTOFF_LEASE")=="1"

func labCanDropCutoffAppend(e *labEpochRuntime)bool{
    if len(e.appendTimes)==0||e.refs<=0{return false}
    var earliest time.Time
    for _,available:=range e.appendTimes{
        if available.IsZero(){return false}
        if earliest.IsZero()||available.Before(earliest){earliest=available}
    }
    seen:=0
    for cutoff,n:=range e.cutoffReaders{
        if cutoff.IsZero()||!cutoff.Before(earliest)||n<=0{return false}
        seen+=n
    }
    return seen==e.refs
}
`);
edit('research_segmented_daemon.go',
  ['logger.Info("segmented audit shutdown",','if labCutoffLease{fmt.Fprintf(os.Stderr,"LAB_CUTOFF_DROPS %d %d\\n",r.cutoffDrops.Load(),cfg.BackgroundFuzz.LabExecution.Used.Load())}\n  logger.Info("segmented audit shutdown",'],
);
edit('research_full_backlog_restart_test.go',
  ['{"historical","mixed","mixed","historical"}','{"hist-control","hist-lease","mixed-control","mixed-lease","mixed-lease","mixed-control","hist-lease","hist-control"}'],
  ['"net/http"', '"net/http"\n "strings"'],
  ['"EF_LAB_IDLE_RAGGED=1","EF_LAB_CUTOFF_PIN_TRACE=1")','"EF_LAB_IDLE_RAGGED=1","EF_LAB_CUTOFF_PIN_TRACE=1")\n   if strings.HasSuffix(arm,"-lease"){c.Env=append(c.Env,"EF_LAB_CUTOFF_LEASE=1")}'],
  ['if arm=="mixed"{ctx=context.WithValue(ctx,labMixedCutoffKey{},true)}','if strings.HasPrefix(arm,"mixed-"){ctx=context.WithValue(ctx,labMixedCutoffKey{},true)}'],
);
