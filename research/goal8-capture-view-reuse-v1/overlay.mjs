import {readFileSync, writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,changes){
  let s=readFileSync(dir+file,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique '+file+': '+a);
    s=s.replace(a,b);
  }
  writeFileSync(dir+file,s);
}

edit('research_segmented_daemon.go',[
  [' _,dup,err:=func()', ' rev,dup,err:=func()'],
  [' snap,err:=w.publish(labPublishOrigin(ctx,"capture"))', ` ctx=labPublishOrigin(ctx,"capture")
 if labCaptureViewReuse&&!dup&&rev>0 {
  ctx=context.WithValue(ctx,labCaptureCoverageKey{},labCaptureCover{e.ID,rev,digest})
 }
 snap,err:=w.publish(ctx)`],
]);
edit('scoped_append_overlap_lab.go',[
  [' rows, err := o.l.side.QueryContext(ctx, "SELECT id,location,source_digest,coalesce(segment_rev,revision),"+record+" FROM', ` columns:=",0,''"
 if labCaptureViewReuse { columns=",revision,origin_digest" }
 var coverage [8]labCaptureCover
 rows, err := o.l.side.QueryContext(ctx, "SELECT id,location,source_digest,coalesce(segment_rev,revision),"+record+columns+" FROM`],
  ['var rev int\n\t\tif err = rows.Scan(&id, &location, &digest, &rev, &raw);', `var rev, captureRev int
        var origin string
        if err = rows.Scan(&id, &location, &digest, &rev, &raw, &captureRev, &origin);`],
  ['\t\tids = append(ids, id)', `        if labCaptureViewReuse {
          coverage[len(ids)%len(coverage)]=labCaptureCover{id,captureRev,origin}
        }
        ids = append(ids, id)`],
  ['}, allowed, segments, appendTimes}, nil','}, allowed, segments, appendTimes, coverage}, nil'],
  [' appendTimes map[string]time.Time\n}', ' appendTimes map[string]time.Time\n coverage [8]labCaptureCover\n}'],
]);
edit('scoped_append_epochs_lab.go',[
  ['type labEpochRuntime struct {', `var labCaptureViewReuse=os.Getenv("EF_LAB_CAPTURE_VIEW_REUSE")=="1"
type labCaptureCoverageKey struct{}
type labCaptureCover struct{
 id string
 rev int
 digest string
}
func (r *labEpochRouter) captureView(w labCaptureCover)(model.Snapshot,bool){
 if w.id==""||w.rev<=0||w.digest==""{return model.Snapshot{},false}
 r.mu.Lock()
 defer r.mu.Unlock()
 if !r.stopping&&r.current!=nil{
  for _,v:=range r.current.coverage{
   if v==w{return r.current.snapshot,true}
  }
 }
 return model.Snapshot{},false
}

type labEpochRuntime struct {`],
  [' cutoffDropAppend func()\n}', ' cutoffDropAppend func()\n coverage [8]labCaptureCover\n snapshot model.Snapshot\n}'],
  ['releaseSealed,nil,nil)', 'releaseSealed,nil,nil,[8]labCaptureCover{},model.Snapshot{})'],
  ['appendTimes map[string]time.Time, cutoffDropAppend func()) bool', 'appendTimes map[string]time.Time, cutoffDropAppend func(), coverage [8]labCaptureCover, snapshot model.Snapshot) bool'],
  ['cutoffDropAppend:cutoffDropAppend}', 'cutoffDropAppend:cutoffDropAppend,coverage:coverage,snapshot:snapshot}'],
  ['\tr.publication.Lock()', `    cover, hasCover := ctx.Value(labCaptureCoverageKey{}).(labCaptureCover)
    hasCover = labCaptureViewReuse && label=="capture" && hasCover && ctx.Err()==nil
    reuse := func(stage string)(model.Snapshot,bool){
      if hasCover&&ctx.Err()==nil{
        if s,ok:=r.captureView(cover);ok{
          if os.Getenv("EF_LAB_PIPELINE_ATTRIBUTION")=="1" {fmt.Fprintf(os.Stderr,"LAB_CAPTURE_VIEW_REUSE %s\\n",stage)}
          return s,true
        }
      }
      return model.Snapshot{},false
    }
    if s,ok:=reuse("before");ok{return s,nil}
    r.publication.Lock()`],
  ['    profile.mark(0)\n\tw, dropAppend', '    profile.mark(0)\n    if s,ok:=reuse("after");ok{return s,nil}\n\tw, dropAppend'],
  ['    if !r.bindPartsWithCutoffs(srv, release, early, releaseSealed,w.appendTimes,cutoffDrop) {', `    snap:=w.Snapshot(ctx)
    if !r.bindPartsWithCutoffs(srv, release, early, releaseSealed,w.appendTimes,cutoffDrop,w.coverage,snap) {`],
  [' return w.Snapshot(ctx), nil', ' return snap, nil'],
]);
edit('research_full_backlog_restart_test.go',[
  ['[]string{"control","pipeline","pipeline","control"}','[]string{"control","reuse","reuse","control"}'],
  ['   if arm=="pipeline"{c.Env=append(c.Env,"EF_LAB_SEAL_PIPELINE=1")}', `   c.Env=append(c.Env,"EF_LAB_SEAL_PIPELINE=1")
   if arm=="reuse"{c.Env=append(c.Env,"EF_LAB_CAPTURE_VIEW_REUSE=1")}`],
]);
