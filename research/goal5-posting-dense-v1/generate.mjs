import assert from 'node:assert/strict';

function edit(source,replacements){
 for(const [a,b] of replacements){
  assert.equal(source.split(a).length,2,a);
  source=source.replace(a,()=>b);
 }
 return source;
}

export function algorithms(page){
 const capped=edit(page,[
  ['unique := 0','unique := 0\n totalPostings := 0'],
  ['if len(p) != 0 {','if len(p) != 0 {\n totalPostings += len(p)'],
  ['min(k, len(x.ids))','min(k, len(x.ids), totalPostings)'],
 ]);
 const adaptive=edit(capped,[
  ['func (x *Index) SearchResearchPage(','func (x *Index) SearchResearchDensePage('],
  ['out := make([]Hit, 0, min(k, len(x.ids), totalPostings))',`
 out := make([]Hit, 0, min(k, len(x.ids), totalPostings))
 if totalPostings >= len(x.ids) {
  return x.scanResearchBlocks(ctx,streams,out,k,avg)
 }`],
 ]);
 return {capped,adaptive:adaptive.slice(adaptive.indexOf('// SearchResearchPage'))};
}

export function benchmark(fanout){
 return edit(fanout,[
  ['fmt.Fprintf(&terms, " s%d", (37*i+shift)%n)',`
  fmt.Fprintf(&terms, " s%d", (37*i+shift)%n)
  if (i+shift)%n < n/8 {
   for term:=range 256{fmt.Fprintf(&terms," h%d",term)}
  }`],
  ['[]int{0, 113}','[]int{0, 113, 227}'],
  ["[]byte{'s', 'c'}","[]byte{'s', 'c', 'h'}"],
  ['\n\t\t\t\tx.SearchResearchPage}','\n\t\t\t\tx.SearchResearchPage,x.SearchResearchDensePage}'],
  ['for pos := range 3 {','for pos := range 4 {'],
  ['slot := (layout + rep + pos) % 3','slot := (layout + rep + pos) % 4'],
  ['[3]string{"heap", "dense", "page"}','[4]string{"heap", "dense", "page", "adaptive"}'],
 ]);
}
