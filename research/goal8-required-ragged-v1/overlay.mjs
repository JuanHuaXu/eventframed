import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function replace(s,a,b){
  if(s.split(a).length!==2)throw Error('Nonunique anchor: '+a);
  return s.replace(a,b);
}
function edit(file,...changes){
  let s=readFileSync(dir+file,'utf8');
  for(const [a,b] of changes)s=replace(s,a,b);
  writeFileSync(dir+file,s);
}
edit('research_recovery_compact_helpers.go',
  [' if len(selected)==0{return false,nil}', ` if len(selected)==0&&disposition=="required"{
  pair:=labIdleRaggedPair(frozen)
  sizes:=make([]int,0,len(frozen))
  for _,g:=range frozen{sizes=append(sizes,len(g.ids))}
  enabled:=os.Getenv("EF_LAB_REQUIRED_RAGGED")=="1"
  fmt.Fprintf(os.Stderr,"LAB_REQUIRED_LAYOUT frozen=%v hot=%d pair=%t enabled=%t\\n",sizes,len(groups[hot].ids),len(pair)==2,enabled)
  if enabled{selected=pair;fallback=len(selected)>0}
 }
 if len(selected)==0{return false,nil}`],
  [' if fallback{fmt.Fprintf(os.Stderr,"LAB_IDLE_RAGGED %d %d\\n",len(selected[0].ids),len(selected[1].ids))}', ` if fallback{
  label:="LAB_IDLE_RAGGED"
  if disposition=="required"{label="LAB_REQUIRED_RAGGED"}
  fmt.Fprintf(os.Stderr,"%s %d %d\\n",label,len(selected[0].ids),len(selected[1].ids))
 }`],
);
edit('research_full_backlog_restart_test.go',
  ['[]string{"eight","twelve","twelve","eight"}','[]string{"control","required","required","control"}'],
  ['            if arm=="twelve"{n=12}\n',''],
  ['        if n==12{c.Env=append(c.Env,"EF_LAB_TWELVE_PHYSICAL=1")}','        c.Env=append(c.Env,"EF_LAB_REQUIRED_RAGGED=0")\n        if arm=="required"{c.Env=append(c.Env,"EF_LAB_REQUIRED_RAGGED=1")}'],
);

const crashSource=new URL('../goal8-idle-ragged-v1/crash_test.go.txt',import.meta.url);
let crash=readFileSync(crashSource,'utf8')
  .replaceAll('TestResearchIdleRaggedCrash','TestResearchRequiredRaggedCrash')
  .replaceAll('labIdleRaggedCrashChild','labRequiredRaggedCrashChild')
  .replaceAll('EF_RAGGED_CRASH_','EF_REQUIRED_RAGGED_CRASH_')
  .replaceAll('RAGGED_CRASH phase=','REQUIRED_RAGGED_CRASH phase=')
  .replaceAll('RAGGED_EXACT rows=','REQUIRED_RAGGED_EXACT rows=');
crash=replace(crash,
  '\t\tt.Setenv("EF_LAB_IDLE_RAGGED", "1")\n\t\tif ok, err := o.labCompactOne(ctx, groups, hot, next, "required", publish, retire, func(string) {}); ok || err != nil {\n\t\t\tt.Fatal("fallback escaped idle scope", ok, err)\n\t\t}\n\t\tok, err := o.labCompactOne(ctx, groups, hot, next, "idle", publish, retire, func(string) {})',
  `        t.Setenv("EF_LAB_REQUIRED_RAGGED", "0")
        if ok, err := o.labCompactOne(ctx, groups, hot, next, "required", publish, retire, func(string) {}); ok || err != nil {
            t.Fatal("required control unexpectedly eligible",ok,err)
        }
        t.Setenv("EF_LAB_REQUIRED_RAGGED", "1")
        ok, err := o.labCompactOne(ctx, groups, hot, next, "required", publish, retire, func(string) {})`);
writeFileSync(dir+'research_required_ragged_crash_test.go',crash);
