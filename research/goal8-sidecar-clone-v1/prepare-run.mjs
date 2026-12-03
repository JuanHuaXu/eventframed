import assert from 'node:assert/strict';
import {closeSync,openSync,readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('gofmt -w internal/handleraudit', `cp "$candidate/native.go.txt" libra/internal/storage/singlefile/research_clone_darwin.go
cp "$candidate/facade.go.txt" libra/libravdb/research_clone_darwin.go
cp "$candidate/store.go.txt" "$st/research_clone_darwin.go"
cp "$candidate/clone_test.go.txt" "$st/research_clone_darwin_test.go"
node "$candidate/overlay.mjs" "$st/research_pair_backup.go" "$st/research_pair_test.go" internal/handleraudit/handler_test.go
gofmt -w internal/handleraudit`);
one("go test -mod=readonly -count=1 -v -run '^Test(OptimisticPairMotion|PairedBackup)$'", "EF_PAIR_CLONE_CUT=1 go test -mod=readonly -count=1 -v -run '^Test(ClonePair|PairedBackupCuts)$'");
one("go test -mod=readonly -race -count=1 -v -timeout=3m -run 'TestReady", `EF_PAIR_CLONE_CUT=1 go test -mod=readonly -race -count=1 -v -run '^Test(ClonePair|PairedBackupCuts)$' "./$st" > "$out/control-race.txt"
go test -mod=readonly -race -count=1 -v -timeout=3m -run 'TestReady`);
const fd=openSync(out,'wx');
try {writeFileSync(fd,s);} finally {closeSync(fd);}
