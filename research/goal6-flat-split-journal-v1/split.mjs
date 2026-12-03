import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('"context"','"context"\n\t"database/sql"');
one('type Config struct {','type Config struct {\n\tLabJournalMode string');
one('type Store struct {','type Store struct {\n\tsplitJournal *sql.DB');
one('\treturn s, nil\n}\n\nfunc (s *Store) Put(',
  '\tswitch config.LabJournalMode {\n'+
  '\tcase "": err = s.ResearchRequireEmbeddedJournal(context.Background())\n'+
  '\tcase "create","open": err = s.ResearchOpenSplitJournal(context.Background(),config.Path,config.LabJournalMode=="create")\n'+
  '\tdefault: err = errors.New("invalid split journal mode")\n\t}\n'+
  '\tif err != nil { _ = s.Close();return nil,err }\n\treturn s, nil\n}\n\nfunc (s *Store) Put(');
one('record, err := s.bayesian.Get(ctx, recordID)\n\tif err == nil {\n\t\tcurrent, _ := record.Metadata["journal_json"].(string)',
  'current, err := s.researchBatchJournalBody(ctx, recordID)\n\tif err == nil {');
one('\tmetadata := map[string]interface{}{\n\t\t"record_type": "frontier_journal",',
  '\tif s.splitJournal != nil {\n'+
  '\t\tif _, err := s.splitJournal.ExecContext(ctx,"INSERT INTO journal(id,payload) VALUES (?,?)",recordID,encoded);err != nil {\n'+
  '\t\t\treturn fmt.Errorf("commit bound SQLite receipt: %w",err)\n\t\t}\n\t\treturn nil\n\t}\n'+
  '\tmetadata := map[string]interface{}{\n\t\t"record_type": "frontier_journal",');
one('func (s *Store) GetBayesianJournal(ctx context.Context, tenantID, journalID string) (model.BayesianJournalEntry, error) {',
  'func (s *Store) GetBayesianJournal(ctx context.Context, tenantID, journalID string) (model.BayesianJournalEntry, error) {\n'+
  '\tif s.splitJournal != nil {return s.readSplitJournal(ctx,tenantID,journalID)}');
one('func (s *Store) Close() error {\n\treturn s.db.Close()',
  'func (s *Store) Close() error {\n\tif s.splitJournal != nil {return errors.Join(s.splitJournal.Close(),s.db.Close())}\n\treturn s.db.Close()');
writeFileSync(path,s);
