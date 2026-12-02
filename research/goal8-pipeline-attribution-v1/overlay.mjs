import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...pairs){
  const path=dir+file;
  let s=readFileSync(path,'utf8');
  for(const [a,b] of pairs){
    if(s.split(a).length!==2)throw new Error('Nonunique anchor in '+file+': '+a);
    s=s.replace(a,b);
  }
  writeFileSync(path,s);
}
edit('research_full_backlog_restart_test.go',
  ['"EF_LAB_RESUMED_RECLAIM=1")','"EF_LAB_RESUMED_RECLAIM=1","EF_LAB_PIPELINE_ATTRIBUTION=1")'],
);
edit('research_segmented_daemon.go',
  ['snap,err:=w.publish(ctx)', 'snap,err:=w.publish(labPublishOrigin(ctx,"capture"))'],
  ['stage="locate"\n mark:=', `stage="locate"
 if labPipelineAttribution {
  originalPublish:=publish
  publish=func(ctx context.Context)(model.Snapshot,error){return originalPublish(labPublishOrigin(ctx,stage))}
 }
 mark:=`],
);
edit('scoped_append_epochs_lab.go',
  ['func (r *labEpochRouter) sweep() error {\n\tr.mu.Lock()', `func (r *labEpochRouter) sweep() error {
    sweepTrace:=labRoutePhaseTrace()
    defer sweepTrace.log("SWEEP","router")
	r.mu.Lock()
    sweepTrace.mark(0)`],
  ['\tr.retired = keep\n\tinFlight :=', '\tr.retired = keep\n sweepTrace.mark(1)\n\tinFlight :='],
  ['\tvar out error\n\tfor _, e := range closeList {\n\t\tout = errors.Join(out, e.runtime.Close())\n\t\te.release()', `    sweepTrace.mark(2)
    sweepTrace.items=len(closeList)
	var out error
	for _, e := range closeList {
        sweepTrace.restart()
		out = errors.Join(out, e.runtime.Close())
        sweepTrace.mark(3)
		e.release()
        sweepTrace.mark(4)`],
  ['\tr.publication.Lock()\n\tdefer r.publication.Unlock()\n\tw, dropAppend, release, err := o.pinParts(ctx)', `    profile:=labRoutePhaseTrace()
    label,_:=ctx.Value(labPublishOriginKey{}).(string)
    if label==""{label="startup"}
    defer profile.log("PUBLISH",label)
	r.publication.Lock()
	defer r.publication.Unlock()
    profile.mark(0)
	w, dropAppend, release, err := o.pinParts(ctx)
    profile.mark(1)`],
  ['\tsrv, err := service.New(handle, enc, cfg)', '\tsrv, err := service.New(handle, enc, cfg)\n    profile.mark(2)'],
  ['\treturn w.Snapshot(ctx), nil\n}', '\tprofile.mark(3)\n return w.Snapshot(ctx), nil\n}'],
);
writeFileSync(dir+'scoped_append_pipeline_attribution_lab.go', `package libravdbstore

import("context";"fmt";"os";"time")

var labPipelineAttribution=os.Getenv("EF_LAB_PIPELINE_ATTRIBUTION")=="1"
type labPublishOriginKey struct{}
func labPublishOrigin(ctx context.Context,origin string)context.Context{
    if !labPipelineAttribution{return ctx}
    return context.WithValue(ctx,labPublishOriginKey{},origin)
}
type labRoutePhaseTiming struct{
    start,last time.Time
    spans [5]time.Duration
    items int
}
func labRoutePhaseTrace()labRoutePhaseTiming{
    if !labPipelineAttribution{return labRoutePhaseTiming{}}
    at:=time.Now()
    return labRoutePhaseTiming{start:at,last:at}
}
func(p *labRoutePhaseTiming)mark(i int){
    if p.start.IsZero(){return}
    end:=time.Now()
    p.spans[i]+=end.Sub(p.last)
    p.last=end
}
func(p *labRoutePhaseTiming)restart(){
    if !p.start.IsZero(){p.last=time.Now()}
}
func(p *labRoutePhaseTiming)log(kind,label string){
    if p.start.IsZero(){return}
    total:=time.Since(p.start)
    fmt.Fprintf(os.Stderr,"LAB_%s_ATTR %d %s %d %d %d %d %d %d %d\\n",kind,p.start.UnixNano(),
        label,p.items,p.spans[0].Nanoseconds(),p.spans[1].Nanoseconds(),p.spans[2].Nanoseconds(),
        p.spans[3].Nanoseconds(),p.spans[4].Nanoseconds(),total.Nanoseconds())
}
`);
