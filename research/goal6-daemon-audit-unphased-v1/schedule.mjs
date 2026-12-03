export const seeds=[672804213,91815542];
export function tick(seed,block,j,op){
  const burst=(block+seed%2)%2===1;
  switch(op){
    case 'capture':return (burst?Math.floor(j/4)*100+j%4*2:j*25)+(seed%19+block*7+j*11)%17;
    case 'recall':return (burst?Math.floor(j/10)*100+j%10*2:j*10)+1+(seed%23+block*13+j*5)%9;
    case 'audit':return burst?Math.floor(j/3)*250+27+(seed%61+block*19+Math.floor(j/3)*11)%61+j%3*6
      :j*83+(seed%43+block*23+j*17)%43;
    case 'rotate':return j*500+460+(seed%47+block*29+j*19)%79;
    default:throw new RangeError(op);
  }
}
