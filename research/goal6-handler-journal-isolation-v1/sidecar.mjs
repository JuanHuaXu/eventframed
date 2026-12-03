import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [store,sqlite]=process.argv.slice(2);
function patch(path,work){
  let s=readFileSync(path,'utf8');
  work((from,to)=>{assert.equal(s.split(from).length,2,from);s=s.replace(from,()=>to);});
  writeFileSync(path,s);
}
patch(store,one=>{
  one('case "create","open": err = s.ResearchOpenSplitJournal(context.Background(),config.Path,config.LabJournalMode=="create")',
      'case "create","open","create-wal","open-wal": err = s.ResearchOpenSplitJournal(context.Background(),config.Path,strings.HasPrefix(config.LabJournalMode,"create"))');
  one('if _, err := s.splitJournal.ExecContext(ctx,"INSERT INTO journal(id,payload) VALUES (?,?)",recordID,encoded);err != nil {',
      `if z!=nil{z.InsertStart=t.Now()}
		_,err:=s.splitJournal.ExecContext(ctx,"INSERT INTO journal(id,payload) VALUES (?,?)",recordID,encoded)
		if z!=nil{z.InsertEnd=t.Now()}
		if err != nil {`);
});
patch(sqlite,one=>{
  one('"path/filepath"','"path/filepath"\n "strings"');
  one('"mode": {"rw"}, "_pragma": {"journal_mode(DELETE)", "synchronous(FULL)"},',
      '"mode": {"rw"}, "_pragma": {"synchronous(FULL)"},');
  one('db.SetMaxOpenConns(1)\n\tif create {',
      `db.SetMaxOpenConns(1)
	modeExpected:="delete"
	if strings.HasSuffix(s.config.LabJournalMode,"-wal"){modeExpected="wal"}
	if create {
		var actual string
		if err:=db.QueryRowContext(ctx,"PRAGMA journal_mode="+modeExpected).Scan(&actual);err!=nil{return err}
		if actual!=modeExpected{return fmt.Errorf("failed to select journal mode: %s",actual)}`);
  one('if mode != "delete" || sync != 2','if mode != modeExpected || sync != 2');
});
