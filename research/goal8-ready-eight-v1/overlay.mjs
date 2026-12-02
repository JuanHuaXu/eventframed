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
edit('scoped_append_four_lab.go',
  ['"context"','"context"\n    "os"'],
  ['// Inspect one committed append frontier.', `var labEightBatch=os.Getenv("EF_LAB_BATCH_EIGHT")=="1"

func labEightEnabled()bool{return labEightBatch&&labOpportunisticFour&&labPhysicalCap()==8&&!labEarlyCredit}
func labReadyReclaimWidth(n int)bool{
    return n==2||(labOpportunisticFour&&n==4)||(labEightEnabled()&&n==8)
}

// Read already-durable rows without waiting for a larger group.
func(o *labOverlapOwner) labReadySealBatch(ctx context.Context,head string,revision int)([]string,error){
    if !labEightEnabled(){return o.labReadyFour(ctx,head,revision)}
    rows,err:=o.l.side.QueryContext(ctx,"SELECT id,revision FROM lab_append_rows WHERE location='append' AND revision>=? ORDER BY revision LIMIT 8",revision)
    if err!=nil{return nil,err}
    defer rows.Close()
    ids:=make([]string,0,8)
    for rows.Next(){
        var id string
        var rev int
        if err:=rows.Scan(&id,&rev);err!=nil{return nil,err}
        if id==""||rev!=revision+len(ids)||(len(ids)==0&&id!=head){return nil,store.ErrStaleSnapshot}
        ids=append(ids,id)
    }
    if err:=rows.Err();err!=nil{return nil,err}
    switch{
    case len(ids)==8:return ids,nil
    case len(ids)>=4:return ids[:4],nil
    default:return nil,nil
    }
}

// Inspect one committed append frontier.`],
);
edit('scoped_append_seal_batch_lab.go',
  ['if len(ids) == 0 || len(ids) > labOverlapCap {','if len(ids)==0||(len(ids)>labOverlapCap&&!(len(ids)==8&&labEightEnabled())) {'],
  ['if len(ids)==4&&i==0{labCut','if (len(ids)==4||len(ids)==8)&&i==0{labCut'],
);
edit('research_reclaim_pair.go',
  ['if len(ids)!=2&&!(labOpportunisticFour&&len(ids)==4){return store.ErrStaleSnapshot}','if !labReadyReclaimWidth(len(ids)){return store.ErrStaleSnapshot}'],
  ['if len(ids)==4&&i==0{labCut','if (len(ids)==4||len(ids)==8)&&i==0{labCut'],
  ['if len(ids)==4{labCut','if len(ids)==4||len(ids)==8{labCut'],
  ['if len(ids)!=2&&len(ids)!=4{return store.ErrStaleSnapshot}','if len(ids)!=2&&len(ids)!=4&&!(len(ids)==8&&labEightEnabled()){return store.ErrStaleSnapshot}'],
  ['// the two logical invalidations of the original two deletes.','// one logical invalidation per deleted row.'],
);
edit('research_segmented_daemon.go',
  ['     four,e:=o.labReadyFour(ctx,id,rev)\n     if e!=nil{return false,rev,stage,e}\n     if len(four)==4{batch=four}', `     ready,e:=o.labReadySealBatch(ctx,id,rev)
     if e!=nil{return false,rev,stage,e}
     if len(ready)>0{batch=ready}`],
  ['if (len(batch)==2||len(batch)==4)&&os.Getenv("EF_RECLAIM_SINGLE")!="1"{','if labReadyReclaimWidth(len(batch))&&os.Getenv("EF_RECLAIM_SINGLE")!="1"{'],
  ['  *rowsPlaced=len(batch)\n return false,rev,stage,nil','  if len(batch)==8{fmt.Fprintf(os.Stderr,"LAB_READY_EIGHT_RETIRED %d\\n",rev)}\n  *rowsPlaced=len(batch)\n return false,rev,stage,nil'],
);
edit('research_full_backlog_restart_test.go',
  ['[]string{"control","retire","retire","control"}','[]string{"control","eight","eight","control"}'],
  ['        if arm=="retire"{c.Env=append(c.Env,"EF_LAB_RETIRE_FIRST=1")}','        c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=0")\n        if arm=="eight"{c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=1")}'],
);

const source=new URL('../goal8-opportunistic-four-v1/crash_test.go.txt',import.meta.url);
let crash=readFileSync(source,'utf8').replaceAll('FourReclaimCrash','EightReclaimCrash')
    .replaceAll('labFourCrashChild','labEightCrashChild')
    .replaceAll('EF_FOUR_CRASH_','EF_EIGHT_CRASH_')
    .replaceAll('FOUR_RECLAIM_','EIGHT_RECLAIM_');
for(const [a,b] of [
  ['"EF_LAB_APPEND_FOUR=1", "EF_LAB_BATCH_FOUR=1",','"EF_LAB_APPEND_FOUR=1", "EF_LAB_BATCH_FOUR=1", "EF_LAB_WIDE_PHYSICAL=1", "EF_LAB_BATCH_EIGHT=1",'],
  ['if !labOpportunisticFour {','if !labEightEnabled() {'],
  ['"four-row arm is not enabled"','"eight-row arm is not enabled"'],
  ['ids := []string{"a1", "a2", "a3", "a4"}','ids := []string{"a1","a2","a3","a4","a5","a6","a7","a8"}'],
  ['\t\t\tif !replay && i == 2 {\n\t\t\t\tif got, err := o.labReadyFour(ctx, ids[0], 1); err != nil || len(got) != 0 {\n\t\t\t\t\tt.Fatal("three must not form a four", got, err)\n\t\t\t\t}\n\t\t\t}', `            if !replay&&i<7{
                want:=0
                if i>=3{want=4}
                if got,err:=o.labReadySealBatch(ctx,ids[0],1);err!=nil||fmt.Sprint(got)!=fmt.Sprint(ids[:want]){
                    t.Fatal("unready width",i,got,err)
                }
            }`],
  ['got, err := o.labReadyFour(ctx, ids[0], 1)','got, err := o.labReadySealBatch(ctx, ids[0], 1)'],
  ['"four-row capacity not enforced"','"eight-row capacity not enforced"'],
  ['len(rows) != 4','len(rows) != 8'],
  ['manifest=4 native=0 replay=4 view=4','manifest=8 native=0 replay=8 view=8'],
])crash=replace(crash,a,b);
writeFileSync(dir+'research_eight_reclaim_crash_test.go',crash);
