import {createHash} from 'node:crypto';
export const sha=x=>createHash('sha256').update(x).digest('hex');
export function allocate(tasks,old,oldFlags,targetFlags){
  const prev=new Set(oldFlags),next=new Set(targetFlags);
  const novel=q=>q.Args.filter(a=>a.startsWith('-')).map(a=>a.replace(/^-+/,'').split('=')[0])
    .filter(f=>next.has(f)&&!prev.has(f)).length;
  const tie=q=>sha('cfg-falsify-natural-v1/'+q.ID);
  const choose=score=>tasks.slice().sort((a,b)=>score(b)-score(a)||tie(a).localeCompare(tie(b))).slice(0,5).map(x=>x.ID);
  return {random:choose(()=>0),uncertainty:choose(q=>Number(old[q.ID]==='reject')),targeted:choose(novel)};
}
