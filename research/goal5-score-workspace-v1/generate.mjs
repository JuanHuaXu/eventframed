import assert from 'node:assert/strict';

function once(s,a,b){
  assert.equal(s.split(a).length,2,a);
  return s.replace(a,()=>b);
}
export function scorer(hybrid,heap){
  const scoreStart=hybrid.indexOf('func (x *Index) scores('),scoreEnd=hybrid.indexOf('\nfunc order(');
  assert(scoreStart>=0&&scoreEnd>scoreStart);
  let score=hybrid.slice(scoreStart,scoreEnd);
  score=once(score,'scores(ctx context.Context, query string) (map[int]float64, error)',
    'workspaceScores(ctx context.Context, query string, work *ResearchWorkspace) error');
  score=score.replaceAll('return nil, ','return ');
  score=once(score,'values := map[int]float64{}','');
  let rewritten=0;
  score=score.replace(/values\[([^\n]+?)\] \+= ([^\n]+)/g,(_,doc,v)=>{
    rewritten++;
    return `work.add(${doc}, ${v})`;
  });
  assert.equal(rewritten,2);
  score=once(score,'return values, nil','return nil');
  let search=heap.slice(heap.indexOf('func (x *Index) SearchResearchHeap('));
  search=once(search,'SearchResearchHeap(ctx context.Context, query string, cap int)',
    'SearchResearchWorkspace(ctx context.Context, query string, cap int, work *ResearchWorkspace)');
  search=once(search,'s, err := x.scores(ctx, query)\n\tif err != nil {',`if x==nil||work==nil||len(work.values)<len(x.ids){
    return nil,errors.New("invalid research workspace")
  }
  if !work.busy.CompareAndSwap(false,true){return nil,errors.New("research workspace already in use")}
  defer work.reset()
  if err := x.workspaceScores(ctx, query, work); err != nil {`);
  search=once(search,'min(cap, len(s))','min(cap, len(work.touched))');
  search=once(search,'for doc, v := range s {','for _, doc := range work.touched {\n v:=work.values[doc]');
  return `package researchpublichybrid
import ("context";"errors";"math";"sort";"unicode/utf8")
${score}
${search}`;
}
