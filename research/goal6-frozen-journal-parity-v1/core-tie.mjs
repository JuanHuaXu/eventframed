import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
function edit(path,apply){
  let s=readFileSync(path,'utf8');
  apply((a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);});
  writeFileSync(path,s);
}
edit(process.argv[2],one=>{
  one('"context"','"bytes"\n\t"context"');
  one('func coreUpHeap(values []coreHeapElement, i int) {',
    'func coreWorse(a,b coreHeapElement)bool{\n\tif a.score!=b.score{return a.score>b.score}\n'+
    '\treturn bytes.Compare(a.ref.ID().Bytes(),b.ref.ID().Bytes())>0\n}\n\nfunc coreUpHeap(values []coreHeapElement, i int) {');
  one('values[parent].score >= values[i].score','!coreWorse(values[i],values[parent])');
  one('values[left].score > values[largest].score','coreWorse(values[left],values[largest])');
  one('values[right].score > values[largest].score','coreWorse(values[right],values[largest])');
  one('\t\t\tif count < k {','\t\t\tincoming:=coreHeapElement{ref:ref,score:distance}\n\t\t\tif count < k {');
  one('heap[count] = coreHeapElement{ref: ref, score: distance}','heap[count] = incoming');
  one('} else if distance < heap[0].score {\n\t\t\t\theap[0] = coreHeapElement{ref: ref, score: distance}',
    '} else if coreWorse(heap[0],incoming) {\n\t\t\t\theap[0] = incoming');
});
edit(process.argv[3],one=>{
  one('selectTopKSearchResults(publicResults, k)','selectTopKSearchResults(publicResults,k,c.config.IndexType==Flat)');
  one('type searchResultMinHeap []*SearchResult','type searchResultMinHeap struct{items []*SearchResult; stable bool}');
  one('return len(h) }','return len(h.items) }');
  one('return h[i].Score < h[j].Score','return h.worse(h.items[i],h.items[j])');
  one('func (h searchResultMinHeap) Swap(i, j int) {\n\th[i], h[j] = h[j], h[i]',
    'func(h searchResultMinHeap) worse(a,b *SearchResult)bool{\n'+
    '\tif h.stable&&a.Score==b.Score{return a.ID>b.ID}\n\treturn a.Score<b.Score\n}\n\n'+
    'func (h searchResultMinHeap) Swap(i, j int) {\n\th.items[i], h.items[j] = h.items[j], h.items[i]');
  one('*h = append(*h, x.(*SearchResult))','h.items = append(h.items,x.(*SearchResult))');
  one('old := *h\n\tn := len(old)\n\titem := old[n-1]\n\t*h = old[:n-1]',
    'old:=h.items\n\tn:=len(old)\n\titem:=old[n-1]\n\th.items=old[:n-1]');
  one('func selectTopKSearchResults(results []*SearchResult, k int)', 'func selectTopKSearchResults(results []*SearchResult,k int,stable bool)');
  one('h := &searchResultMinHeap{}','h := &searchResultMinHeap{stable:stable}');
  one('if r.Score <= (*h)[0].Score {',
    'if (stable && !h.worse(h.items[0],r)) || (!stable && r.Score <= h.items[0].Score) {');
});
