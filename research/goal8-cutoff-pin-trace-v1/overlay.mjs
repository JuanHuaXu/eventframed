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
edit('scoped_append_overlap_lab.go',
  ['rows, err := o.l.side.QueryContext(ctx, "SELECT id,location,source_digest,coalesce(segment_rev,revision) FROM lab_append_rows WHERE revision IS NOT NULL ORDER BY revision")',
   `record:="''"
 if labCutoffPinTrace{record="CASE WHEN location='append' THEN request ELSE '' END"}
 rows, err := o.l.side.QueryContext(ctx, "SELECT id,location,source_digest,coalesce(segment_rev,revision),"+record+" FROM lab_append_rows WHERE revision IS NOT NULL ORDER BY revision")`],
  ['allowed := map[string]bool{}','allowed := map[string]bool{}\n var appendTimes map[string]time.Time\n if labCutoffPinTrace{appendTimes=map[string]time.Time{}}'],
  ['var id, location, digest string','var id, location, digest, raw string'],
  ['rows.Scan(&id, &location, &digest, &rev)','rows.Scan(&id, &location, &digest, &rev, &raw)'],
  ['allowed[id] = true', `allowed[id] = true
   if labCutoffPinTrace{
    var in labCaptureIntent
    if err:=json.Unmarshal([]byte(raw),&in);err!=nil||in.Event.ID!=id||in.Event.TenantID!="a"||in.Event.AvailableAt.IsZero(){
      return labOverlapView{},store.ErrStaleSnapshot
    }
    appendTimes[id]=in.Event.AvailableAt
   }`],
  ['}, allowed, segments}, nil','}, allowed, segments, appendTimes}, nil'],
  ['segments map[string]*Store','segments map[string]*Store\n appendTimes map[string]time.Time'],
);
edit('scoped_append_epochs_lab.go',
  ['"errors"', '"errors"\n "fmt"'],
  ['refs          int','refs          int\n appendTimes map[string]time.Time\n cutoffReaders map[time.Time]int'],
  ['\tr.mu.Lock()\n\tdefer r.mu.Unlock()\n\tif r.stopping {', `    return r.bindPartsWithCutoffs(s,release,appendRelease,releaseSealed,nil)
}
func (r *labEpochRouter) bindPartsWithCutoffs(s *service.Service, release, appendRelease func(), releaseSealed bool, appendTimes map[string]time.Time) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.stopping {`],
  ['releaseSealed: releaseSealed}', 'releaseSealed: releaseSealed,appendTimes:appendTimes}'],
  ['e.refs++\n\tr.mu.Unlock()\n\tdefer func() { r.mu.Lock(); e.refs--; r.mu.Unlock() }()', `e.refs++
 hinted,eligible:=0,0
 if labCutoffPinTrace{
  if e.cutoffReaders==nil{e.cutoffReaders=map[time.Time]int{}}
  e.cutoffReaders[q.AsOf]++
  hinted=len(e.appendTimes)
  for _,a:=range e.appendTimes{if q.AsOf.IsZero()||!q.AsOf.Before(a){eligible++}}
 }
	r.mu.Unlock()
	defer func() {
   r.mu.Lock()
   e.refs--
   if labCutoffPinTrace{
    if e.cutoffReaders[q.AsOf]==1{delete(e.cutoffReaders,q.AsOf)}else{e.cutoffReaders[q.AsOf]--}
   }
   r.mu.Unlock()
   if labCutoffPinTrace{fmt.Fprintf(os.Stderr,"LAB_CUTOFF_ROUTE %d %d %d %d\\n",time.Now().UnixNano(),q.AsOf.Unix(),hinted,eligible)}
 }()`],
  ['r.bindParts(srv, release, early, releaseSealed)', 'r.bindPartsWithCutoffs(srv, release, early, releaseSealed,w.appendTimes)'],
);
edit('research_segmented_daemon.go',
  [' var reclaimAt time.Time',' var reclaimAt time.Time\n var pinProbe labCutoffPinProbe\n if labCutoffPinTrace{ctx=context.WithValue(ctx,labCutoffPinKey{},&pinProbe)}'],
  ['   err:=attempt()', '   pinProbe.id=""\n   err:=attempt()\n   if labCutoffPinTrace&&stage=="reclaim"&&pinProbe.id!=""&&errors.Is(err,errLabAppendPinned){r.labTraceCutoffPin(pinProbe.id)}'],
);
edit('research_reclaim_pair.go',
  ['if o.pins[id]>0{stamp(1);return errLabAppendPinned}', 'if o.pins[id]>0{labNoteCutoffPin(ctx,id);stamp(1);return errLabAppendPinned}'],
);
writeFileSync(dir+'scoped_append_cutoff_trace_lab.go', `package libravdbstore

import("context";"fmt";"os";"time")

var labCutoffPinTrace=os.Getenv("EF_LAB_CUTOFF_PIN_TRACE")=="1"
type labCutoffPinKey struct{}
type labCutoffPinProbe struct{id string}

func labNoteCutoffPin(ctx context.Context,id string){
    if p,_:=ctx.Value(labCutoffPinKey{}).(*labCutoffPinProbe);p!=nil{p.id=id}
}

// Observe router state after a refusal without taking the router mutex
// while the append owner is locked. This cannot authorize reclamation.
func(r *labEpochRouter) labTraceCutoffPin(id string){
    var old,eligible,idle,current int
    r.mu.Lock()
    if e:=r.current;e!=nil&&!e.appendTimes[id].IsZero(){current++}
    for _,e:=range r.retired{
        available,ok:=e.appendTimes[id]
        if !ok||e.appendRelease==nil{continue}
        if e.refs==0{idle++}
        for cutoff,n:=range e.cutoffReaders{
            if cutoff.IsZero()||!cutoff.Before(available){eligible+=n}else{old+=n}
        }
    }
    r.mu.Unlock()
    fmt.Fprintf(os.Stderr,"LAB_CUTOFF_PIN %d %s %d %d %d %d\\n",time.Now().UnixNano(),id,old,eligible,idle,current)
}
`);
edit('research_full_backlog_restart_test.go',
  ['{"staged","ragged","ragged","staged"}','{"historical","mixed","mixed","historical"}'],
  ['if arm=="ragged"{c.Env=append(c.Env,"EF_LAB_IDLE_RAGGED=1")}',
   'c.Env=append(c.Env,"EF_LAB_IDLE_RAGGED=1","EF_LAB_CUTOFF_PIN_TRACE=1")'],
  ['report:=labStagedMixedTraffic(t,ctx,transport,endAt,root)',
   'if arm=="mixed"{ctx=context.WithValue(ctx,labMixedCutoffKey{},true)}\n    report:=labStagedMixedTraffic(t,ctx,transport,endAt,root)'],
);
edit('research_staged_mixed_traffic_test.go',
  ['"path/filepath"','"path/filepath"\n "strings"'],
  ['type labStagedLoadRecall struct {','type labMixedCutoffKey struct{}\n\ntype labStagedLoadRecall struct {\n Live bool\n LiveHits int'],
  ['cut := fixed.Add(time.Duration(x.Expected-1) * time.Second)', `cut := fixed.Add(time.Duration(x.Expected-1) * time.Second)
            query:="water gauge inventory reservoir flow bridge test reading sluice"
            mixed,_:=ctx.Value(labMixedCutoffKey{}).(bool)
            x.Live=mixed&&i%4==0
            if x.Live{
                cut=time.Now().UTC()
                query="Who checked the northern water meter? The park survey team checked it."
            }`],
  ['Query: "water gauge inventory reservoir flow bridge test reading sluice", AsOf: cut','Query: query, AsOf: cut'],
  ['packet.BayesianShadow.JournalID == "" || len(packet.Candidates) != x.Expected', 'packet.BayesianShadow.JournalID == "" || (!x.Live&&len(packet.Candidates) != x.Expected)'],
  ['if prior, ok := expected[row.ID]; !ok || prior != row.Content || row.AvailableAt.After(cut) || seen[row.ID] {', `
                if row.TenantID!="a"||row.AvailableAt.After(cut)||seen[row.ID]{return}
                if prior,ok:=expected[row.ID];ok {
                    if prior!=row.Content{return}
                }else if x.Live&&(strings.HasPrefix(row.ID,"mixed-reopen-")||strings.HasPrefix(row.ID,"resumed-reopen-"))&&
                    strings.Contains(row.Content,"The park survey team checked it."){
                    x.LiveHits++
                }else{`],
);
