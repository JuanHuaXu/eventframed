import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [main,tau,batch]=process.argv.slice(2);
for (const path of [main,tau,batch]) {
  let code=readFileSync(path,'utf8');
  if(path===main){
    const field=/([\t ]+writeMu\s+sync\.RWMutex\n)/;
    assert.equal(code.match(new RegExp(field.source,'g')).length,1);
    code=code.replace(field,'$1\tlabTrace *labOwnerTrace\n');
  }
  let count=0;
  code=code.replace(/(^func[^\n]+\n)([\s\S]*?)(?=^func|$(?![\s\S]))/gm,(all,header,body)=>{
    const name=header.match(/^func\s*\(s \*Store\)\s*(\w+)\(/)?.[1];
    if(!name)return all;
    if (name==='LabApplyReady') {
      const a='s.writeMu.Lock()\n\tlocked := time.Now()\n\tdefer s.writeMu.Unlock()';
      assert.equal(body.split(a).length,2);
      count++;
      return header+body.replace(a,'ownerAsked, ownerAcquired := s.labOwnerLock(false)\n\tlocked := time.Now()\n\tdefer s.labOwnerUnlock("LabApplyReady",false,ownerAsked,ownerAcquired)');
    }
    return header+body.replace(/s\.writeMu\.(R?)Lock\(\)\n\tdefer s\.writeMu\.\1Unlock\(\)/g,(_,r)=>{
      count++;
      const read=Boolean(r);
      return `ownerAsked, ownerAcquired := s.labOwnerLock(${read})\n\tdefer s.labOwnerUnlock("${name}",${read},ownerAsked,ownerAcquired)`;
    });
  });
  assert.equal(count,path===main?20:1,path);
  assert(!/s\.writeMu\.(R?)Lock\(/.test(code),path);
  writeFileSync(path,code);
}
