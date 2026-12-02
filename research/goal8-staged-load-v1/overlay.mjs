import {readFileSync,writeFileSync} from 'node:fs';
const path='internal/store/libravdbstore/research_full_backlog_restart_test.go';
let src=readFileSync(path,'utf8');
const edits=[
  ['\n\t"bytes"',''],
  ['"database/sql"',''],
  [' "net/url"',''],
  [' "github.com/JuanHuaXu/eventframed/internal/model"',''],
  ['{"full","staged","staged","full","witness","corrupt"}','{"full","staged","staged","full"}'],
  ['"EF_STAGED_STARTUP_HARNESS=1")','"EF_STAGED_STARTUP_HARNESS=1","EF_LAB_AUDIT_AGE=1")'],
  ['&http.Transport{DialContext:', '&http.Transport{DisableKeepAlives:true,DialContext:'],
  ['t.Logf("STAGED_RESTART arm=%s rows=%d kill=SIGKILL bound_us=%d ready_us=%d fresh_ack_us=%d", arm,n,\n        boundAt.Sub(exitAt).Microseconds(),endAt.Sub(exitAt).Microseconds(),firstAck.Sub(exitAt).Microseconds())',
   `report.Arm=arm
    report.ExitToReadyUS=endAt.Sub(exitAt).Microseconds()
    report.BoundUS=boundAt.Sub(exitAt).Microseconds()
    rawReport,err:=json.Marshal(report)
    if err!=nil{t.Fatal(err)}
    t.Logf("STAGED_MIXED_LOAD %s",rawReport)`],
];
const start=src.indexOf('    stamp:=time.Unix(1700003600,0).UTC()');
const end=src.indexOf('    if err=os.WriteFile(filepath.Join(root,"first-capture-done")',start);
if(start<0||end<0)throw new Error('Missing first-Capture test block');
src=src.slice(0,start)+`    report:=labStagedMixedTraffic(t,ctx,transport,endAt,root)
`+src.slice(end);
const bad=src.indexOf('    if arm=="corrupt"{');
const next=src.indexOf('\treplacement := command(true)',bad);
if(bad<0||next<0)throw new Error('Missing corruption fixture block');
src=src.slice(0,bad)+src.slice(next);
// The earlier generated import lines use one leading space, not a tab.
edits[0][0]=' "bytes"';
for(const [a,b] of edits){
  if(src.split(a).length!==2)throw new Error('Nonunique anchor: '+a);
  src=src.replace(a,b);
}
writeFileSync(path,src);
