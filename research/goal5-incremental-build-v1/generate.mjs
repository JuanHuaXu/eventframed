import assert from 'node:assert/strict';
import {heapModes} from '../goal5-incremental-heap-v1/generate.mjs';

function edit(s,pairs){
 for(const [a,b,n=1] of pairs){
  assert.equal(s.split(a).length,n+1,a);
  s=s.replaceAll(a,()=>b);
 }
 return s;
}
export function packedBuilder(s){
 const start=s.indexOf('func newIndex('),end=s.indexOf('func (x *Index) Stats()');
 assert(start>=0&&end>start);
 return s+'\n'+edit(s.slice(start,end),[
  ['func newIndex(ctx context.Context, docs []Document, asOf time.Time, packed bool)',
   'func NewResearchPackedLean(ctx context.Context, docs []Document, asOf time.Time)'],
  [`if packed {
		x.packed = make(map[string][]uint32)
	} else {
		x.postings = make(map[string][]posting)
	}`,'x.packed = make(map[string][]uint32)'],
  ['seen := map[string]bool{}','seen := make(map[string]bool,len(docs))'],
  ['for i, d := range eligible {',`
  x.ids=make([]string,0,len(eligible))
  x.lengths=make([]int,0,len(eligible))
  x.byID=make(map[string]int,len(eligible))
  freq:=make(map[string]int)
  for i,d:=range eligible{`],
  ['freq := map[string]int{}','if len(freq)>1024{freq=make(map[string]int)}else{clear(freq)}'],
  [`if packed {
				v, err := compactPosting(i, tf)
				if err != nil {
					return nil, err
				}
				x.packed[term] = append(x.packed[term], v)
			} else {
				x.postings[term] = append(x.postings[term], posting{i, tf})
			}`,`v,err:=compactPosting(i,tf)
    if err!=nil{return nil,err}
    x.packed[term]=append(x.packed[term],v)`],
 ]);
}

export function builderModes(base){
 return edit(heapModes(base),[
  ['Recorder string','Recorder, Builder string'],
  ['rate int, hybrid, retain bool','rate int, hybrid, retain, lean bool'],
  ['o, api := newViewOwner(hybrid), newBudgetAPI(hybrid)',`
   o, api := newViewOwner(hybrid), newBudgetAPI(hybrid)
   build:=NewResearchPacked
   if lean{build=NewResearchPackedLean}`],
  ['x, err := NewResearchPacked(context.Background(), seed, seed[0].AvailableAt)',
   'x, err := build(context.Background(),seed,seed[0].AvailableAt)'],
  ['next,e:=NewResearchPacked(context.Background(),docs,cutoff)','next,e:=build(context.Background(),docs,cutoff)'],
  ['if retain{row.Recorder="raw"}','if retain{row.Recorder="raw"}\n row.Builder="baseline"\n if lean{row.Builder="lean"}'],
  ['shift := 9613','shift := 19801'],
  ['shift = 10781','shift = 22619'],
  [`for pos:=range 4{
    arm:=(pair+pos)%4
    row:=loadedRebuild(t,seed,batches,qs,rate,arm%2==1,arm>=2)`,
   `for pos:=range 2{
    row:=loadedRebuild(t,seed,batches,qs,rate,true,false,(pair+pos)%2==1)`],
 ]);
}
