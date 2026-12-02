import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...pairs){
  const path=dir+file;
  let src=readFileSync(path,'utf8');
  for (const [before,after] of pairs){
    if(src.split(before).length!==2)throw new Error('Nonunique anchor in '+file+': '+before);
    src=src.replace(before,after);
  }
  writeFileSync(path,src);
}
edit('research_placement_degraded_test.go',
  ['if recovering||phase=="steady"', 'if recovering||phase=="steady"||phase=="backlog"'],
  [' if recovering{\n  raw,err:=os.ReadFile(filepath.Join(base,"intent.json"))', ` if phase=="backlog" {
  healthy()
  ids:=make([]string,labPhysicalCap())
  expected:=map[string]string{}
  fixed:=time.Unix(1700000000,0).UTC()
  evidence:=[][2]string{
   {"Which map covers the north bank?","The survey team indexed it under sheet 12."},
   {"Where is the water gauge?","The gauge is in the inventory room."},
   {"How was the reservoir inspected?","The commissioner tested the downstream flow."},
   {"Who recorded the bridge test?","The district engineer logged the load reading."},
   {"When did the sluice open?","The harbor office reported noon."},
   {"Why did the ferry turn back?","A broken navigation beacon blocked passage."},
   {"What power source feeds the pump?","An auxiliary diesel generator drives it."},
   {"Which road leads to the dam?","The eastern approach runs through a tunnel."},
   {"Who calibrated the anemometer?","The weather station technician ran a reference test."},
  }
  build:=func(i int)model.CaptureTurnRequest{
   id:=fmt.Sprintf("backlog-%02d",i)
   q:=makeTurn(id,1,evidence[i][0],evidence[i][1])
   q.Turn.SessionID=id
   stamp:=fixed.Add(time.Duration(i)*time.Second)
   q.Turn.OccurredAt,q.Turn.ObservedAt,q.Turn.AvailableAt=stamp,stamp,stamp
   return q
  }
  for i:=range ids{
   q:=build(i)
   ids[i]=q.Turn.ID
   capture(q,recovering)
   if recovering{requireMarker(q.Turn.ID,"retired")}else{requireMarker(q.Turn.ID,"append")}
  }
  current:=recall(fixed.Add(time.Minute),ids...)
  for _,row:=range current.Candidates{expected[row.Event.ID]=row.Event.Content}
  historical:=recall(fixed.Add(2*time.Second),ids[:3]...)
  for _,row:=range historical.Candidates{
   if row.Event.Content!=expected[row.Event.ID]||row.Event.AvailableAt.After(fixed.Add(2*time.Second)){t.Fatal("history payload/cutoff mismatch",row.Event.ID)}
  }
  contents,err:=json.Marshal(expected)
  if err!=nil{t.Fatal(err)}
  if recovering {
   previous,err:=os.ReadFile(filepath.Join(base,"backlog-contents"))
   if err!=nil||!bytes.Equal(previous,contents){t.Fatal("payload mismatch after recovery",err)}
   t.Logf("BACKLOG_RECOVERED rows=%d markers=retired exact_replay=true history=true",len(ids))
   return
  }
  code,raw,_:=request("POST","/v1/turns:capture",build(len(ids)))
  var fault model.ErrorResponse
  if code!=503||json.Unmarshal(raw,&fault)!=nil||fault.Code!="capture_busy"{t.Fatal("did not enforce backlog hard cap",code,string(raw))}
  if err=os.WriteFile(filepath.Join(base,"backlog-contents"),contents,0600);err!=nil{t.Fatal(err)}
  if err=os.WriteFile(filepath.Join(base,"backlog-ready"),[]byte(fmt.Sprint(len(ids))),0600);err!=nil{t.Fatal(err)}
  if err=labRestartWaitFile(ctx,filepath.Join(base,"backlog-stop"));err!=nil{t.Fatal(err)}
  return
 }
 if recovering{
  raw,err:=os.ReadFile(filepath.Join(base,"intent.json"))`],
);
edit('research_placement_restart_load_test.go',
  ['arms := []string{"four","eight","early","early","eight","four"}','arms := []string{"four","eight","eight","four"}'],
  ['arms = []string{"four","eight","early","early","eight","four"}','arms = []string{"four","eight","eight","four"}'],
);
edit('research_mixed_recovery_test.go',
  ['due:=start.Add(time.Duration(i)*interval)', `// One fixed burst-and-gap schedule shared by both arms.
            jitter := [...]time.Duration{0,-9,8,-6,11,-4,-7,7}
            due:=start.Add(time.Duration(i)*interval+jitter[i%len(jitter)]*time.Millisecond)`],
);
