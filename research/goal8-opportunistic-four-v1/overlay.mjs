import {readFileSync, writeFileSync} from 'node:fs';
const dir = 'internal/store/libravdbstore/';
function edit(file, ...pairs) {
  const path = dir + file;
  let src = readFileSync(path, 'utf8');
  for (const [old, replacement] of pairs) {
    if (src.split(old).length !== 2) throw new Error(`Nonunique anchor in ${file}: ${old}`);
    src = src.replace(old, replacement);
  }
  writeFileSync(path, src);
}

edit('scoped_append_overlap_lab.go',
  ['const labOverlapCap = 2', `var labOverlapCap = func() int {
    if os.Getenv("EF_LAB_APPEND_FOUR") == "1" { return 4 }
    return 2
}()

var labOpportunisticFour = labOverlapCap == 4 && os.Getenv("EF_LAB_BATCH_FOUR") == "1"`],
  ['"context"', '"context"\n "os"']);

edit('research_reclaim_pair.go',
  ['if len(ids)!=2||ids[0]==ids[1]{return store.ErrStaleSnapshot}\n o.mu.Lock()\n defer o.mu.Unlock()\n digests:=make(map[string]string,2)\n var key int\n var pairLocation string',
   `if len(ids)!=2&&!(labOpportunisticFour&&len(ids)==4){return store.ErrStaleSnapshot}
 o.mu.Lock()
 defer o.mu.Unlock()
 digests:=make(map[string]string,len(ids))
 var key int
 var pairLocation string`],
  ['var pairLocation string\n for _,id:=range ids{', `var pairLocation string
 for _,id:=range ids{
  if id==""||digests[id]!=""{return store.ErrStaleSnapshot}`],
);
// There is a second pair-only compatibility implementation in this file.
// Scope the uncommitted retirement cut to the generalized function.
const reclaimPath = dir + 'research_reclaim_pair.go';
const reclaim = readFileSync(reclaimPath, 'utf8');
const limit = reclaim.indexOf('// Only the private append store');
const matched = 'if n,err:=r.RowsAffected();err!=nil||n!=1{return store.ErrStaleSnapshot}';
if (limit < 0) throw new Error('Missing reclaim boundary');
let pair = reclaim.slice(0,limit);
for (const [from,to] of [
  ['defer tx.Rollback()\n for _,id:=range ids{','defer tx.Rollback()\n for i,id:=range ids{'],
  [matched,`${matched}
  if len(ids)==4&&i==0{labCut(filepath.Dir(o.l.corpus.config.Path),"retire","during",rev)}`],
  [' return tx.Commit()\n}', ` if err:=tx.Commit();err!=nil{return err}
 if len(ids)==4{labCut(filepath.Dir(o.l.corpus.config.Path),"retire","after",rev)}
 return nil
}`],
]){
  if(pair.split(from).length!==2)throw new Error('Missing retirement cut anchor: '+from);
  pair=pair.replace(from,to);
}
writeFileSync(reclaimPath,pair+reclaim.slice(limit));
edit('scoped_append_seal_batch_lab.go',
  ['\t\tif abort && i == 0 {', '\t\tif len(ids)==4&&i==0{labCut(filepath.Dir(o.l.corpus.config.Path),"seal","during",key)}\n\t\tif abort && i == 0 {']);

edit('research_segmented_daemon.go',
  ['    peer,e:=labWaitForPair(ctx,o,rev)\n    if e!=nil{return false,rev,stage,e}\n    if peer!=""{batch=append(batch,peer)}',
   `    if labOpportunisticFour {
     four,e:=o.labReadyFour(ctx,id,rev)
     if e!=nil{return false,rev,stage,e}
     if len(four)==4{batch=four}
    }
    if len(batch)==1{
     peer,e:=labWaitForPair(ctx,o,rev)
     if e!=nil{return false,rev,stage,e}
     if peer!=""{batch=append(batch,peer)}
    }`],
  ['if len(batch)==2&&os.Getenv("EF_RECLAIM_SINGLE")!="1"{',
   'if (len(batch)==2||len(batch)==4)&&os.Getenv("EF_RECLAIM_SINGLE")!="1"{']);

writeFileSync(dir + 'scoped_append_four_lab.go', `package libravdbstore

import (
    "context"

    "github.com/JuanHuaXu/eventframed/internal/store"
)

// Inspect one committed append frontier. This never waits for peers.
// The single placement worker revalidates every chosen row at seal.
func (o *labOverlapOwner) labReadyFour(ctx context.Context, head string, revision int) ([]string, error) {
    rows, err := o.l.side.QueryContext(ctx, "SELECT id,revision FROM lab_append_rows WHERE location='append' AND revision>=? ORDER BY revision LIMIT 4", revision)
    if err != nil { return nil, err }
    defer rows.Close()
    var ids []string
    for rows.Next() {
        var id string
        var rev int
        if err := rows.Scan(&id, &rev); err != nil { return nil, err }
        if id == "" || rev != revision + len(ids) || (len(ids) == 0 && id != head) {
            return nil, store.ErrStaleSnapshot
        }
        ids = append(ids, id)
    }
    if err := rows.Err(); err != nil { return nil, err }
    if len(ids) != 4 { return nil, nil }
    return ids, nil
}
`);

edit('research_placement_restart_load_test.go',
  ['{"warm","memo","memo","warm"}', '{"two","four-pair","four-batch","four-batch","four-pair","two"}'],
  ['{"warm","memo"}', '{"two","four-pair","four-batch","four-batch","four-pair","two"}'],
  ...['BOUNDED_COMPACT','MULTIWAY_CAP','PRISTINE_HANDOFF'].map(flag => [
    `if arm=="warm"||arm=="memo"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_${flag}=1")}`, `p.cmd.Env=append(p.cmd.Env,"EF_LAB_${flag}=1")`,
  ]),
  ['if arm=="memo"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_VIEW_MEMO=1")}', `if recoverFlag=="1"{
    p.cmd.Env=append(p.cmd.Env,"EF_LAB_VIEW_MEMO=1")
    if arm!="two"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_APPEND_FOUR=1")}
    if arm=="four-batch"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_BATCH_FOUR=1")}
   }`],
);
