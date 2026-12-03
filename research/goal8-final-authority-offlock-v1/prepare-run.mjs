import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
const from='gofmt -w internal/journalgen';
assert.equal(s.split(from).length,2);
s=s.replace(from,`cp "$final/publish.go.txt" internal/journalgen/final_publish.go
cp "$final/publish_test.go.txt" internal/journalgen/final_publish_test.go
node "$final/overlay.mjs" internal/journalgen/handoff.go internal/journalgen/handoff_test.go "$st/research_generation_darwin.go" internal/handleraudit/handler_test.go
gofmt -w internal/journalgen`);
s=s.replaceAll('FairCorpusCancellationUnqueues)$','FairCorpusCancellationUnqueues|FinalPublicationLeavesSuccessorWritable|FinalPublicationCuts)$');
writeFileSync(out,s,{flag:'wx'});
