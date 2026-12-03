import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
const from='gofmt -w internal/journalgen';
assert.equal(s.split(from).length,2);
s=s.replace(from,`cp "$initial/initial.go.txt" internal/journalgen/initial.go
cp "$initial/initial_test.go.txt" internal/journalgen/initial_test.go
cp "$initial/initial_store_test.go.txt" "$st/research_initial_darwin_test.go"
node "$initial/overlay.mjs" internal/journalgen/journal.go internal/journalgen/handoff.go internal/journalgen/handoff_test.go "$st/store.go" "$st/research_generation_darwin.go" internal/handleraudit/handler_test.go
gofmt -w internal/journalgen`);
s=s.replaceAll('FinalPublicationCuts)$','FinalPublicationCuts|InitialAuthorityProcessCuts|InitialHandoffWaitDoesNotHoldCorpus)$');
writeFileSync(out,s,{flag:'wx'});
