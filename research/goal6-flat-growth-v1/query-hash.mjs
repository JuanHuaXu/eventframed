const tags=['xyloberyl','velocitrine','tantalube','mesocobalt','turbofeldspar',
  'thermolapis','solargneiss','nephrotungsten'];

export function queryCounts(text,dim=32){
  const out=Array(dim).fill(0);
  for(const word of text.toLowerCase().split(/[^\p{L}\p{N}_.\/-]+/u).filter(Boolean)){
    let hash=14695981039346656037n;
    for(const b of new TextEncoder().encode(word)) hash=BigInt.asUintN(64,(hash^BigInt(b))*1099511628211n);
    out[Number(hash%BigInt(dim))]+=(hash>>63n)?-1:1;
  }
  return out;
}

export const probeTexts=tags.map(tag=>'calibration review '+tag);
