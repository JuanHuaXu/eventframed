import {createHash} from 'node:crypto';
const label='eventframed-first-capture-attribution-v1';
const digest=s=>createHash('sha256').update(label+':'+s).digest();
const indexes=Array.from({length:8},(_,i)=>i);
const kinds=['same-off','cross-off','cross-on'];
const rank=(tag,values)=>values.slice().sort((a,b)=>Buffer.compare(digest(tag+':'+a),digest(tag+':'+b)));
const first=(tag)=>new Set(rank(tag,indexes).slice(0,4));
const sealed=first('cut');
const stageFirst=Object.fromEntries(kinds.map(k=>[k,first('role:'+k)]));
export const blocks=indexes.map(i=>{
  const seed=digest('seed:'+i).readUInt32BE();
  const cut=sealed.has(i)?'archive-sealed':'archive-unsealed';
  const pairs=rank('pair:'+i,kinds).map(kind=>{
    const role=Number(stageFirst[kind].has(i));
    return [role,1-role].map(r=>({seed,cut,kind,role:r,width:kind==='same-off'?1:r,traced:kind==='cross-on'}));
  });
  return {i,seed,cut,pairs};
});
