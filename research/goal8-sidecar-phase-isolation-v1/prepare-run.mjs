import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('gofmt -w internal/handleraudit', `cp "$phase/phase.go.txt" "$st/research_clone_phase_darwin.go"
node "$phase/overlay.mjs" "$st/research_clone_darwin.go" "$st/research_pair_test.go" "$st/research_clone_darwin_test.go" internal/handleraudit/handler_test.go
gofmt -w internal/handleraudit`);
one('TestHandlerAuditTrace/^burst$/^669241$', 'TestHandlerAuditTrace/^burst$/^612289$');
writeFileSync(out,s,{flag:'wx'});
