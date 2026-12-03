import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [engine,api]=process.argv.slice(2);
let src=readFileSync(engine,'utf8');
const first=src.indexOf('func (e *Engine) flushBatch() error');
const end=src.indexOf('\nfunc ',first+1);
assert.ok(first>=0&&end>first);
let part=src.slice(first,end);
function edit(a,b){assert.equal(part.split(a).length,2,a);part=part.replace(a,()=>b);}
edit('e.mu.Lock()\n\tdefer e.mu.Unlock()',`
 e.mu.Lock()
 var visible []labVisibleItem
 defer func(){
  if len(visible)==0{e.mu.Unlock();return}
  lower:=time.Now()
  e.mu.Unlock()
  upper:=time.Now()
  labVisibilityMu.Lock()
  for _,x:=range visible{
   if _,exists:=labVisibilityRows[x.id];exists{panic("duplicate lab visibility")}
   labVisibilityRows[x.id]=LabVisibilityWindow{Lower:lower,Upper:upper,LSN:x.lsn}
  }
  labVisibilityMu.Unlock()
 }()
`);
edit('signalErr(nil)',`
 if labVisibilityEnabled.Load(){
  for i:=range entries{
   b:=&entries[i]
   if b.collection!="_eventframe_bayesian"{continue}
   for j:=0;j<b.count();j++{
    id,_:=b.entryAt(j).Metadata["journal_id"].(string)
    if strings.HasPrefix(id,"lab-tau-result-v1:"){
     if !e.walSync || b.commitLSN==0{panic("lab result missing sync or LSN")}
     visible=append(visible,labVisibleItem{id,b.commitLSN})
    }
   }
  }
 }
 signalErr(nil)`);
src=src.slice(0,first)+part+src.slice(end)+`
type labVisibleItem struct{id string;lsn uint64}
type LabVisibilityWindow struct{
 Lower,Upper time.Time
 LSN uint64
}
var labVisibilityEnabled atomic.Bool
var labVisibilityMu sync.Mutex
var labVisibilityRows map[string]LabVisibilityWindow

func LabSetVisibility(on bool){
 labVisibilityMu.Lock()
 defer labVisibilityMu.Unlock()
 labVisibilityRows=make(map[string]LabVisibilityWindow)
 labVisibilityEnabled.Store(on)
}

func LabVisibility(id string)(LabVisibilityWindow,bool){
 labVisibilityMu.Lock()
 defer labVisibilityMu.Unlock()
 row,ok:=labVisibilityRows[id]
 return row,ok
}
`;
writeFileSync(engine,src);
writeFileSync(api,readFileSync(api,'utf8')+`
func LabSetVisibility(on bool){singlefile.LabSetVisibility(on)}
func LabVisibility(id string)(time.Time,time.Time,uint64,bool){
 w,ok:=singlefile.LabVisibility(id)
 return w.Lower,w.Upper,w.LSN,ok
}
`);
