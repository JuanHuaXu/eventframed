import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
const path=dir+'research_repeated_archives_test.go';
function substitute(s,a,b){
  if(s.split(a).length!==2)throw Error('Nonunique prior source anchor: '+a);
  return s.replace(a,b);
}
let source=readFileSync(path,'utf8');
for(const [a,b] of [
  ['const arcRetained=12','const arcRetained=16'],
  ['id<15','id<19'],
  ['LIMIT 217','LIMIT 281'],
  ['len(rows)>216','len(rows)>280'],
  ['mode!="cutoff"','mode!="cutoff"&&mode!="cutoffBatch"'],
  ['v.lab.mode=="cutoff"','(v.lab.mode=="cutoff"||v.lab.mode=="cutoffBatch")'],
  ['mode string\n failed bool','mode string\n holdArchive int\n cutAfterCommit func()\n failed bool'],
  [' id:=a.nextArchive\n if a.failed',' id:=a.nextArchive\n if id==a.holdArchive{a.mu.Unlock();return cycle,false,nil}\n if a.failed'],
  [' a.files[id]=&arcFile{db:target,status:"archived",rows:16}',
   ' if a.cutAfterCommit!=nil{a.cutAfterCommit()}\n a.files[id]=&arcFile{db:target,status:"archived",rows:16}'],
])source=substitute(source,a,b);
writeFileSync(path,source);

const prior=readFileSync(new URL('../goal8-repeated-archive-v1/load_test.go.txt',import.meta.url),'utf8');
let header=prior.slice(0,prior.indexOf('func TestResearchRepeatedArchiveLoad'));
header=header.replace(' "encoding/json"\n','').replace(' "fmt"\n','').replace(' "os"\n','');
header=substitute(header,'Skipped int }','Skipped int; AckFromStartUS int64 }');
header=substitute(header,' ReopenUS int64',' FirstAckFromStartUS int64');
const start=prior.indexOf('   captureJobs,recallJobs:=');
const end=prior.indexOf('   if len(r.Cycles)',start);
if(start<0||end<0)throw Error('prior workload boundary not found');
let wave=prior.slice(start,end);
for(const [a,b] of [
  ['make(chan arcReply,160)','make(chan arcReply,offers)'],
  ['   start:=time.Now().Add(30*time.Millisecond)\n',''],
  ['i<160','i<offers'],
  ['arcOffer{9+i,due}','arcOffer{firstID+i,due}'],
  ['     r.US=time.Since(x.due).Microseconds()',
   '     now:=time.Now()\n     r.US=now.Sub(x.due).Microseconds()\n     if !r.Busy&&r.Err==nil{r.AckFromStartUS=now.Sub(start).Microseconds()}'],
  ['r:=arcLoad{Mode:mode,AuditDemand:50}','r:=arcLoad{Mode:a.mode,AuditDemand:50}'],
  ['     r.SkippedPaths+=x.Skipped',
   '     r.SkippedPaths+=x.Skipped\n     if x.AckFromStartUS>0&&(r.FirstAckFromStartUS==0||x.AckFromStartUS<r.FirstAckFromStartUS){r.FirstAckFromStartUS=x.AckFromStartUS}'],
  ['take(captures,160','take(captures,offers'],
])wave=substitute(wave,a,b);
writeFileSync(dir+'research_archive_wave_test.go',header+
  'func runArchiveWave(t *testing.T,ctx context.Context,a *arcLab,firstID,offers int,start time.Time)arcLoad{\n'+wave+
  '  return r\n}\n');
