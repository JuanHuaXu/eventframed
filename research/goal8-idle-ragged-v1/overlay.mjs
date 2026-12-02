import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...pairs){
  const path=dir+file;
  let source=readFileSync(path,'utf8');
  for(const [a,b] of pairs){
    if(source.split(a).length!==2)throw new Error('Nonunique anchor in '+file+': '+a);
    source=source.replace(a,b);
  }
  writeFileSync(path,source);
}
const selector='research_recovery_compact_helpers.go';
edit(selector,
  ['\n for i:=1;i<len(frozen);i++{','\n var selected []labFrozenGroup\n fallback:=false\n for i:=1;i<len(frozen);i++{'],
  ['  if key < -20000{return false,errors.New("deferred image key range exhausted")}\n  \n  selected:=frozen[i-1:i+1]', '  selected=frozen[i-1:i+1]'],
  ['  ids:=make([]string,0,len(selected)*size)', `  break
 }
 if len(selected)==0&&disposition=="idle"&&os.Getenv("EF_LAB_IDLE_RAGGED")=="1"{
  selected=labIdleRaggedPair(frozen)
  fallback=len(selected)>0
 }
 if len(selected)==0{return false,nil}
 if key < -20000{return false,errors.New("deferred image key range exhausted")}
 size:=len(selected[0].ids)
 ids:=make([]string,0,16)`],
  ['  if len(selected)==4{fmt.Fprintf(os.Stderr,"LAB_COMPACT multiway %d\\n",len(ids))}\n  return true,nil\n }\n return false,nil\n}', ` if len(selected)==4{fmt.Fprintf(os.Stderr,"LAB_COMPACT multiway %d\\n",len(ids))}
 if fallback{fmt.Fprintf(os.Stderr,"LAB_IDLE_RAGGED %d %d\\n",len(selected[0].ids),len(selected[1].ids))}
 return true,nil
}

// Input is sorted by row count and key with the hot group removed.
// Do not consume a singleton or create an image above the existing cap.
func labIdleRaggedPair(frozen []labFrozenGroup) []labFrozenGroup {
 for len(frozen)>0&&len(frozen[0].ids)<2{frozen=frozen[1:]}
 if len(frozen)<2||len(frozen[0].ids)+len(frozen[1].ids)>16{return nil}
 return frozen[:2]
}`],
);
edit('scoped_append_merge_lab.go',
  ['\t\tif pendingID == "" && abort && i == 0 {',
   '\t\tif pendingID==""&&i==0{labCut(filepath.Dir(o.l.corpus.config.Path),"fuse","during",-dst)}\n\t\tif pendingID == "" && abort && i == 0 {'],
);
edit('research_full_backlog_restart_test.go',
  ['{"full","staged","staged","full"}','{"staged","ragged","ragged","staged"}'],
  ['if arm!="full"{c.Env=append(c.Env,"EF_LAB_STAGED_STARTUP=1")}',
   'c.Env=append(c.Env,"EF_LAB_STAGED_STARTUP=1")\n   if arm=="ragged"{c.Env=append(c.Env,"EF_LAB_IDLE_RAGGED=1")}'],
);
edit('research_staged_mixed_traffic_test.go',
  ['"context"','"context"\n "database/sql"\n "net/url"'],
  ['Retired, Replayed, CatchupImages int','Retired, Replayed, CatchupImages int\n TerminalSizes []int'],
  ['result.CatchupImages, err = labCompactCatchupWitness(ctx, db)', `result.CatchupImages, err = labCompactCatchupWitness(ctx, db)`],
  ['\treturn result\n}', `    dsn:=url.URL{Scheme:"file",Path:db,RawQuery:"mode=ro&_pragma=busy_timeout(25)"}
    sqlDB,err:=sql.Open("sqlite",dsn.String())
    if err!=nil{t.Fatal(err)}
    defer sqlDB.Close()
    rows,err:=sqlDB.QueryContext(ctx,"SELECT count(*) FROM lab_append_rows WHERE location='retired' GROUP BY segment_rev ORDER BY max(revision)")
    if err!=nil{t.Fatal(err)}
    defer rows.Close()
    for rows.Next(){
        var n int
        if err=rows.Scan(&n);err!=nil{t.Fatal(err)}
        result.TerminalSizes=append(result.TerminalSizes,n)
    }
    if err=rows.Err();err!=nil{t.Fatal(err)}
    return result
}`],
);
