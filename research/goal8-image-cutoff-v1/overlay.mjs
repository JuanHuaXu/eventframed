import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...changes){
  const path=dir+file;
  let s=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique '+file+': '+a);
    s=s.replace(a,b);
  }
  writeFileSync(path,s);
}
edit('scoped_append_reclaim_lab.go',
  ['func labPlacedDigest(ctx context.Context, s *Store, id string) (string, error) {',`func labPlacedDigest(ctx context.Context, s *Store, id string) (string, error) {
    digest,_,err:=labPlacedEvidence(ctx,s,id)
    return digest,err
}
func labPlacedEvidence(ctx context.Context, s *Store, id string) (string,time.Time,error) {`],
  ['\t\treturn "", err\n\t}\n\tif len(events) != 1','\t\treturn "",time.Time{},err\n\t}\n\tif len(events) != 1'],
  ['\t\treturn "", store.ErrStaleSnapshot\n\t}\n\treturn receiptFingerprint(events[0])','\t\treturn "",time.Time{},store.ErrStaleSnapshot\n\t}\n    d,err:=receiptFingerprint(events[0])\n    return d,events[0].AvailableAt,err'],
);
edit('scoped_append_view_memo_lab.go',
  ['"os"','"os"\n    "time"\n    libra "github.com/xDarkicex/libravdb/libravdb"'],
  ['    hits, checks int','    hits, checks int\n    available map[*Store]map[string]time.Time\n    flatCount map[*Store]int'],
  ['func (m *labViewMemo) verify(', `var labPruneFutureImages = os.Getenv("EF_LAB_IMAGE_CUTOFF")=="1"

func(o *labOverlapOwner) verifyViewTime(ctx context.Context,s *Store,id,digest string)(time.Time,error){
 if !labPruneFutureImages{return time.Time{},o.verifyViewRow(ctx,s,id,digest)}
 if !labMemoEnabled{
    d,at,err:=labPlacedEvidence(ctx,s,id)
    if err!=nil{return time.Time{},err}
    if digest==""||d!=digest{return time.Time{},store.ErrStaleSnapshot}
    return at,nil
 }
 m:=&o.viewMemo
 var at time.Time
 err:=m.verify(ctx,s,id,digest,func(ctx context.Context,s *Store,id string)(string,error){
    d,t,e:=labPlacedEvidence(ctx,s,id)
    at=t
    return d,e
 })
 if err!=nil{return time.Time{},err}
 if at.IsZero(){return m.available[s][id],nil}
 if m.rows[s][id]==digest {
    if m.available==nil{m.available=map[*Store]map[string]time.Time{}}
    if m.available[s]==nil{m.available[s]=map[string]time.Time{}}
    m.available[s][id]=at
 }
 return at,nil
}
// A cached count is valid only for the same open immutable handle.
func(m *labViewMemo) completeFlatImage(ctx context.Context,s *Store,listed int)bool{
 if n,ok:=m.flatCount[s];ok{return n==listed}
 c,err:=s.collection(ctx,"a")
 if err!=nil||c.Config().IndexType!=libra.Flat{return false}
 n:=int(c.Stats(ctx).LiveRecordCount)
 if n<=0||n>labMemoMaxRowsPerImage{return false}
 if m.flatCount==nil{m.flatCount=map[*Store]int{}}
 m.flatCount[s]=n
 return n==listed
}

func (m *labViewMemo) verify(`],
);
edit('scoped_append_overlap_lab.go',
  [' var appendTimes map[string]time.Time\n if labCutoffPinTrace',` type imageProof struct{ rows,known int; earliest time.Time }
 var proof map[*Store]imageProof
 if labPruneFutureImages{proof=map[*Store]imageProof{}}
 var appendTimes map[string]time.Time
 if labCutoffPinTrace`],
  ['\t\t\tif err = o.verifyViewRow(ctx, seg, id, digest); err != nil {\n\t\t\t\treturn labOverlapView{}, err\n\t\t\t}',`            at,e:=o.verifyViewTime(ctx,seg,id,digest)
            if e!=nil{return labOverlapView{},e}
            if proof!=nil{
                b:=proof[seg]
                b.rows++
                if !at.IsZero(){
                    b.known++
                    if b.earliest.IsZero()||at.Before(b.earliest){b.earliest=at}
                }
                proof[seg]=b
            }`],
  ['\treturn labOverlapView{labCaptureTiers{o.base, o.lane, o.l, "lab-overlap:" + hash, snap}, allowed, segments, appendTimes, coverage}, nil',`    var cutoffs map[*Store]time.Time
    if proof!=nil{
        cutoffs=map[*Store]time.Time{}
        for seg,b:=range proof{
            if b.rows==b.known&&o.viewMemo.completeFlatImage(ctx,seg,b.rows){cutoffs[seg]=b.earliest}
        }
    }
\treturn labOverlapView{labCaptureTiers{o.base, o.lane, o.l, "lab-overlap:" + hash, snap}, allowed, segments, appendTimes, coverage,cutoffs}, nil`],
  [' coverage [8]labCaptureCover\n}', ' coverage [8]labCaptureCover\n imageEarliest map[*Store]time.Time\n}'],
);
edit('scoped_append_merge_lab.go',
  ['delete(o.viewMemo.rows, s)','delete(o.viewMemo.rows,s)\n        delete(o.viewMemo.available,s)\n        delete(o.viewMemo.flatCount,s)'],
);
edit('scoped_append_immutable_lab.go',
  ['o.viewMemo.rows = nil','o.viewMemo.rows=nil\n    o.viewMemo.available=nil\n    o.viewMemo.flatCount=nil'],
);
edit('scoped_append_native_rank_lab.go',
  ['\t\t\tsources = append(sources, s)',`            if earliest:=w.imageEarliest[s];!earliest.IsZero()&&cutoff.Before(earliest){
                scopedprobe.Count(ctx,"future_images_skipped")
                continue
            }
\t\t\tsources = append(sources, s)`],
);
edit('research_full_backlog_restart_test.go',
  ['[]string{"control","eight","eight","control"}','[]string{"control","prune","prune","control"}'],
  ['        c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=0")\n        if arm=="eight"{c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=1")}',`        c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=1","EF_LAB_IMAGE_CUTOFF=0")
        if arm=="prune"{c.Env=append(c.Env,"EF_LAB_IMAGE_CUTOFF=1")}`],
);
