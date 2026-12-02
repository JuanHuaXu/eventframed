import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

export function authority(witnesses) {
  const db=new DatabaseSync(':memory:');
  db.exec('CREATE TABLE authority (scope INTEGER PRIMARY KEY, value INTEGER NOT NULL, observed INTEGER NOT NULL, expires INTEGER NOT NULL)');
  const insert=db.prepare('INSERT INTO authority VALUES(?,?,?,?)');
  for(const args of witnesses)insert.run(...args);
  const single=db.prepare('SELECT value FROM authority WHERE scope=? AND observed<=? AND expires>?');
  const multiple=db.prepare(
    'SELECT a.scope, a.value FROM json_each(?) AS request JOIN authority AS a ON a.scope=request.value WHERE a.observed<=? AND a.expires>?',
  );
  const point=(scope,at)=>single.get(scope,at,at)?.value??null;
  function batch(scopes,at) {
    assert(scopes.length<=24 && new Set(scopes).size===scopes.length, 'invalid witness batch');
    const out=new Map();
    if(scopes.length===0)return out;
    for(const r of multiple.all(JSON.stringify(scopes),at,at))out.set(r.scope,r.value);
    return out;
  }
  return {point,batch,close:()=>db.close()};
}
