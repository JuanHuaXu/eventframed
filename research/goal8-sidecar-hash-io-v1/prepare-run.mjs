import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('gofmt -w internal/handleraudit', `cp "$hashio/hash.go.txt" "$st/research_hash_darwin.go"
cp "$hashio/hash_test.go.txt" "$st/research_hash_darwin_test.go"
node "$hashio/overlay.mjs" "$st/research_clone_phase_darwin.go" "$st/research_pair_test.go" internal/handleraudit/handler_test.go
gofmt -w internal/handleraudit`);
s=s.replaceAll('^Test(ClonePair|PairedBackupCuts)$','^Test(BoundedSidecarDigest|ClonePair|PairedBackupCuts)$');
one('TestHandlerAuditTrace/^burst$/^612289$', 'TestHandlerAuditTrace/^burst$/^578419$');
writeFileSync(out,s,{flag:'wx'});
