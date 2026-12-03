import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('switch config.LabJournalMode {',`token,err:=s.reservation(context.Background())
 if err!=nil{_ =s.Close();return nil,err}
 if token!=""&&config.LabJournalMode!="safe-open"&&config.LabJournalMode!="safe-create"{
   _ =s.Close();return nil,errors.New("reserved journal requires safe mode")
 }
 switch config.LabJournalMode {
 case "safe-open","safe-create": err=s.openReservedJournal(context.Background(),config.LabJournalMode=="safe-create")`);
one('func (s *Store) Backup(ctx context.Context, destination string) error {',`func (s *Store) Backup(ctx context.Context, destination string) error {
 if s.splitJournal!=nil{return errors.New("bound journal requires paired backup")}`);
writeFileSync(path,s);
const side=process.argv[3];
let q=readFileSync(side,'utf8');
const needle='path := corpus + ".journal.sqlite"';
assert.equal(q.split(needle).length,2);
q=q.replace(needle,()=>`if create{cut("legacy-owner")}
 ${needle}`);
writeFileSync(side,q);
