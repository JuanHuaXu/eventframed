import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file=process.argv[2];
let s=readFileSync(file,'utf8');
function section(header,next,edit){
  const a=s.indexOf(header),b=s.indexOf(next,a+header.length);
  assert.ok(a>=0&&b>a);
  let p=s.slice(a,b);
  const one=(from,to)=>{assert.equal(p.split(from).length,2,from);p=p.replace(from,()=>to);};
  edit(one);
  s=s.slice(0,a)+p+s.slice(b);
}
section('func (s *Store) Put(ctx','func (s *Store) PutComposition',one=>{
  one('\n\ts.writeMu.Lock()',`
 t,z:=researchForeground(ctx,false)
 if z!=nil{defer func(){z.Return=t.Now()}()}
 s.writeMu.Lock()
 if z!=nil{z.Writer=t.Now()}`);
  one('s.eventMu.Lock()','s.eventMu.Lock()\n if z!=nil{z.Event=t.Now()}');
  one('err = s.db.WithTx(ctx,','if z!=nil{z.InsertStart=t.Now()}\n err = s.db.WithTx(ctx,');
  one('\n\tif err != nil {\n\t\t// Resolve','\n if z!=nil{z.InsertEnd=t.Now()}\n\tif err != nil {\n\t\t// Resolve');
});
section('func (s *Store) PutBayesianJournal','func journalStripe',one=>{
  one('\n\tencoded, err :=',`
 t,z:=researchForeground(ctx,true)
 if z!=nil{defer func(){z.Return=t.Now()}()}
 encoded, err :=`);
  one('\n\trecordID :=','\n if z!=nil{z.Encoded=t.Now()}\n recordID :=');
  one('stripe.Lock()','stripe.Lock()\n if z!=nil{z.Stripe=t.Now()}');
  one('s.writeMu.RLock()','s.writeMu.RLock()\n if z!=nil{z.Writer=t.Now()}');
  one('if err := s.bayesian.Insert(ctx, recordID, nil, metadata); err != nil {',`
 if z!=nil{z.InsertStart=t.Now()}
 insertErr:=s.bayesian.Insert(ctx,recordID,nil,metadata)
 if z!=nil{z.InsertEnd=t.Now()}
 if err:=insertErr;err!=nil{`);
});
writeFileSync(file,s);
