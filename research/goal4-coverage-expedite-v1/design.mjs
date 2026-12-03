import assert from 'node:assert/strict';

const pairs=[];
for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)pairs.push([i,j]);
const pattern=(x,i,j)=>((x>>i)&1)|(((x>>j)&1)<<1);

export function designMask(n,featureAt,seed,rule){
  assert(Number.isSafeInteger(n)&&n>=0);
  assert(['coverage','stop-random'].includes(rule));
  const counts=new Uint16Array(60),mask=new Uint8Array(n);
  let state=(seed^0x37d49fa1)>>>0||1;
  function random(){
    state^=state<<13;state^=state>>>17;state^=state<<5;
    return (state>>>0)/2**32;
  }
  let occupied=0,chosenSlotTotal=0,attempts=0;
  for(let lo=0;lo+32<n;lo+=32){
    let threshold=-1,tie=-1;
    for(let j=0;j<8;j++){
      const t=lo+4*j,x=featureAt(t),aux=random();
      assert(Number.isInteger(x)&&x>=0&&x<64);
      let score=aux;
      if(rule==='coverage'){
        score=0;
        for(let p=0;p<pairs.length;p++)score+=1/(1+counts[4*p+pattern(x,...pairs[p])]);
      }
      if(j<3){
        if(score>threshold||score===threshold&&aux>tie){threshold=score;tie=aux;}
        continue;
      }
      if(j<7&&(score<threshold||score===threshold&&aux<=tie))continue;
      mask[t]=1;attempts++;chosenSlotTotal+=j;
      for(let p=0;p<pairs.length;p++){
        const i=4*p+pattern(x,...pairs[p]);
        if(counts[i]++===0)occupied++;
      }
      break;
    }
  }
  return {mask,occupied,attempts,chosenSlotTotal,bytes:counts.byteLength+mask.byteLength};
}

export function auditMask(mask,featureAt){
  const cells=new Uint8Array(60);
  let attempts=0,chosenSlotTotal=0;
  for(let t=0;t<mask.length;t++)if(mask[t]){
    attempts++;
    chosenSlotTotal+=(t%32)/4;
    const x=featureAt(t);
    for(let p=0;p<pairs.length;p++)cells[4*p+pattern(x,...pairs[p])]=1;
  }
  return {attempts,chosenSlotTotal,occupied:cells.reduce((n,x)=>n+x,0)};
}
