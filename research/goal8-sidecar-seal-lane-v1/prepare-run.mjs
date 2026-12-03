import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('gofmt -w internal/handleraudit', `cp "$seal/lane.go.txt" internal/handleraudit/seal_lane.go
cp "$seal/lane_test.go.txt" internal/handleraudit/seal_lane_test.go
node "$seal/overlay.mjs" "$st/research_clone_darwin.go" "$st/research_pair_test.go" "$st/research_clone_darwin_test.go" internal/handleraudit/handler_test.go
gofmt -w internal/handleraudit`);
one("TestReady.*|TestHandlerAuditTrace/^burst$/^108127$", "TestSealLaneCapacityAndQuiet|TestReady.*|TestHandlerAuditTrace/^burst$/^415091$");
writeFileSync(out,s,{flag:'wx'});
