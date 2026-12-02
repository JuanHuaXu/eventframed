import {readFileSync,writeFileSync} from 'node:fs';
const dir='internal/store/libravdbstore/';
function edit(file,...changes){
  const path=dir+file;
  let s=readFileSync(path,'utf8');
  for(const [a,b] of changes){
    if(s.split(a).length!==2)throw Error('Nonunique anchor: '+a);
    s=s.replace(a,b);
  }
  writeFileSync(path,s);
}
edit('research_segmented_daemon.go',
  ['type labDaemonWriter struct{', `type labLiveEightKey struct{}
type labLiveEightGate struct{ state atomic.Uint32 }

// A successful fresh Capture may enable the wider background batch.
// Do not arm on replay, failed publication, or the synchronous drain.
func(g *labLiveEightGate) permit(rev int,duplicate bool){
 if g==nil||rev<=0||duplicate||g.state.Load()!=0||!g.state.CompareAndSwap(0,1){return}
 if labResumedReclaim{fmt.Fprintf(os.Stderr,"LAB_READY_EIGHT_ARMED %d\\n",rev)}
 g.state.Store(2)
}
func(g *labLiveEightGate) ready()bool{return g!=nil&&g.state.Load()==2}

type labDaemonWriter struct{`],
  [' wake chan struct{}\n}', ' wake chan struct{}\n liveEight *labLiveEightGate\n}'],
  [' select{case w.wake<-struct{}{}:default:}', ' w.liveEight.permit(rev,dup)\n select{case w.wake<-struct{}{}:default:}'],
  [' wake:=make(chan struct{},1)\n capture,err:=service.New(labDaemonWriter{Store:l.corpus,owner:o,publish:publish,wake:wake}', ' wake:=make(chan struct{},1)\n liveEight:=&labLiveEightGate{}\n capture,err:=service.New(labDaemonWriter{Store:l.corpus,owner:o,publish:publish,wake:wake,liveEight:liveEight}'],
  ['  placementCtx,finishFault:=labInstallPairLoadFault(context.Background(),root,logger)', '  placementCtx,finishFault:=labInstallPairLoadFault(context.Background(),root,logger)\n  placementCtx=context.WithValue(placementCtx,labLiveEightKey{},liveEight)'],
  ['     ready,e:=o.labReadySealBatch(ctx,id,rev)', `     choose:=o.labReadyFour
     if gate,_:=ctx.Value(labLiveEightKey{}).(*labLiveEightGate);gate.ready(){
      choose=o.labReadySealBatch
     }
     ready,e:=choose(ctx,id,rev)`],
);
