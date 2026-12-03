import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('func upHeap(h []heapElement, i int) {','func upHeap(h []heapElement, i int, worse func(heapElement,heapElement)bool) {');
one('if h[parent].score >= h[i].score {','if !worse(h[i],h[parent]) {');
one('func downHeap(h []heapElement, i, n int) {','func downHeap(h []heapElement, i, n int, worse func(heapElement,heapElement)bool) {');
one('h[left].score > h[largest].score','worse(h[left],h[largest])');
one('h[right].score > h[largest].score','worse(h[right],h[largest])');
one('limit := k\n','limit := k\n\tworse:=func(a,b heapElement)bool{\n'+
  '\t\tif a.score!=b.score{return a.score>b.score}\n'+
  '\t\treturn idx.vectors[a.vecIdx].ID>idx.vectors[b.vecIdx].ID\n\t}\n');
one('if count < limit {\n\t\t\theapBuf[count] = heapElement{vecIdx: i, score: distance}',
  'incoming:=heapElement{vecIdx:i,score:distance}\n\t\tif count < limit {\n\t\t\theapBuf[count] = incoming');
one('upHeap(heapBuf, count)','upHeap(heapBuf,count,worse)');
one('} else if distance < heapBuf[0].score {\n\t\t\theapBuf[0] = heapElement{vecIdx: i, score: distance}',
  '} else if worse(heapBuf[0],incoming) {\n\t\t\theapBuf[0] = incoming');
assert.equal(s.split('downHeap(heapBuf, 0, count)').length,3);
s=s.replaceAll('downHeap(heapBuf, 0, count)','downHeap(heapBuf,0,count,worse)');
writeFileSync(path,s);
