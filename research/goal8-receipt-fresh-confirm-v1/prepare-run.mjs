import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
const from='gofmt -w internal/journalgen';
assert.equal(s.split(from).length,2);
s=s.replace(from,`node "$fresh/receipt_overlay.mjs" internal/journalgen/journal.go "$st/research_foreground_trace.go" "$st/store.go" internal/handleraudit/handler_test.go "$st/research_initial_darwin_test.go"
gofmt -w internal/journalgen`);
const seed='TestHandlerAuditTrace/^burst$/^669241$';
assert.equal(s.split(seed).length,2);
s=s.replace(seed,'TestHandlerAuditTrace/^burst$/^807317$');
writeFileSync(out,s,{flag:'wx'});
