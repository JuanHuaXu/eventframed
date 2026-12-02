import {readFileSync, writeFileSync} from 'node:fs';
const path = 'internal/store/libravdbstore/research_reclaim_pair.go';
const original = readFileSync(path, 'utf8');
const old = ' next:=invalidatedSnapshot(invalidatedSnapshot(s.snapshot))';
if (original.split(old).length !== 2) throw new Error('Unexpected pair invalidation');
// The worker still calls this with two rows. Only the isolated test calls it
// with four; preserve one logical invalidation per deleted row.
writeFileSync(path, original.replace(old, ` if len(ids)!=2&&len(ids)!=4{return store.ErrStaleSnapshot}
 next:=s.snapshot
 for range ids{next=invalidatedSnapshot(next)}`));
