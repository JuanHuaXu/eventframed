import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const f=process.argv[2];
let s=readFileSync(f,'utf8');
const old=`func (e *Engine) listVisibleAtLSN(collectionName string, snapshotLSN uint64, fn func(*temporalRecord) bool) error {
	e.mu.RLock()
	defer e.mu.RUnlock()`;
const next=`func (e *Engine) listVisibleAtLSN(collectionName string, snapshotLSN uint64, fn func(*temporalRecord) bool, mark ...func(bool)) error {
	if len(mark)!=0 {mark[0](false)}
	e.mu.RLock()
	defer e.mu.RUnlock()
	if len(mark)!=0 {mark[0](true)}`;
assert.equal(s.split(old).length,2);
s=s.replace(old,()=>next);
const epoch=`func (e *Engine) ResolveLSN(lsn uint64) (time.Time, error) {
	e.mu.RLock()
	defer e.mu.RUnlock()`;
assert.equal(s.split(epoch).length,2);
s=s.replace(epoch,()=>`func (e *Engine) ResolveLSN(lsn uint64) (time.Time, error) {
	return e.ResearchResolveLSN(lsn,nil)
}

func (e *Engine) ResearchResolveLSN(lsn uint64,mark func(bool)) (time.Time,error) {
	if mark!=nil{mark(false)}
	e.mu.RLock()
	defer e.mu.RUnlock()
	if mark!=nil{mark(true)}`);
writeFileSync(f,s);
const p=process.argv[3];
let t=readFileSync(p,'utf8');
const header='func (db *Database) SnapshotAtLSN(ctx context.Context, lsn uint64) (*TemporalSnapshot, error) {';
assert.equal(t.split(header).length,2);
t=t.replace(header,()=>`${header}
	return db.ResearchSnapshotAtLSN(ctx,lsn,nil)
}
func (db *Database) ResearchSnapshotAtLSN(ctx context.Context, lsn uint64,mark func(bool)) (*TemporalSnapshot,error) {`);
const lookup='ts, err := eng.ResolveLSN(lsn)';
assert.equal(t.split(lookup).length,2);
t=t.replace(lookup,()=>`var ts time.Time
	var err error
	if mark==nil{
		ts,err=eng.ResolveLSN(lsn)
	}else{
		probe,ok:=eng.(interface{ResearchResolveLSN(uint64,func(bool))(time.Time,error)})
		if !ok{return nil,fmt.Errorf("storage engine does not support LSN probe")}
		ts,err=probe.ResearchResolveLSN(lsn,mark)
	}`);
writeFileSync(p,t);
