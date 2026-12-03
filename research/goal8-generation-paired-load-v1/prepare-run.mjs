import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('gofmt -w internal/handleraudit', `mkdir -p internal/journalgen
cp "$genbase/journal.go.txt" internal/journalgen/journal.go
cp "$genbase/journal_test.go.txt" internal/journalgen/journal_test.go
cp "$genpending/handoff.go.txt" internal/journalgen/handoff.go
cp "$genpending/handoff_test.go.txt" internal/journalgen/handoff_test.go
cp "$pairgen/gen_hooks.go.txt" internal/journalgen/paired.go
node "$genpending/overlay.mjs" internal/journalgen/journal.go
node "$pairgen/gen_overlay.mjs" internal/journalgen/journal.go
cp "$pairgen/store.go.txt" "$st/research_generation_darwin.go"
cp "$pairgen/store_test.go.txt" "$st/research_generation_darwin_test.go"
node "$pairgen/overlay.mjs" "$st/store.go" "$st/research_sidecar.go" "$st/research_inventory.go" internal/handleraudit/handler_test.go
gofmt -w internal/journalgen
gofmt -w internal/handleraudit`);
s=s.replaceAll('^Test(ClonePair|PairedBackupCuts)$','^Test(GenerationNativePair|ClonePair|PairedBackupCuts|PendingRecovery|WritesDuringPending)$');
s=s.replaceAll('"./$st" > "$out/control','"./$st" ./internal/journalgen > "$out/control');
writeFileSync(out,s,{flag:'wx'});
