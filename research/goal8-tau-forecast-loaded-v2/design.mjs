import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

function hash(seed,i){
  let x=(seed+Math.imul(i,0x85ebca6b))>>>0;
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return (x^(x>>>16))>>>0;
}
export function lag(seed,i,context,shifted=false){
  const x=hash(seed,i);
  if(x%8===0)return 0;
  const band=(x>>>4)%10;
  const start=context===0?(band<6?14:band<8?28:39):(band<5?8:band<8?25:37);
  return start+(x>>>10)%5+(shifted?7+(x>>>16)%4:0);
}
export function evaluate(checks,stream){
  let total=0;
  for(const t of stream){
    const k=t===0?-1:checks.findIndex(x=>x>=t);
    if(t!==0&&k<0)return Infinity;
    total+=k<0?checks.length:k+1+(checks[k]-t)/12;
  }
  return total/stream.length;
}
const valid=q=>q.length<=5&&q[0]>=8&&q[0]<=22&&q.at(-1)===56&&
 q.slice(1).every((x,i)=>x-q[i]>=6&&x-q[i]<=22);
function* arbitrary(q=[]){
  const last=q.at(-1);
  if(last===56){yield q;return;}
  if(q.length===5)return;
  for(let x=last===undefined?8:last+6;x<=(last===undefined?22:Math.min(last+22,56));x++)
    yield* arbitrary([...q,x]);
}
function* periodic(){
  for(let start=8;start<=22;start++)for(let step=6;step<=22;step++){
    let t=start;
    const q=[];
    while(t<56){q.push(t);t+=step;}
    q.push(56);
    if(valid(q))yield q;
  }
}
function best(options,stream){
  let winner=null;
  let min=Infinity;
  for(const q of options){
    assert.ok(valid(q));
    const score=evaluate(q,stream);
    if(score<min){winner=q;min=score;}
  }
  assert.ok(winner);
  return {slots:winner,cost:min};
}
export function fit(){
  return [0,1].map(c=>{
    const train=Array.from({length:512},(_,i)=>lag(0x6ea7923d+c,i,c)).map(x=>x?x+6:0);
    return {context:c,timer:best(periodic(),train),forecast:best(arbitrary(),train)};
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(fit(),null,2));
