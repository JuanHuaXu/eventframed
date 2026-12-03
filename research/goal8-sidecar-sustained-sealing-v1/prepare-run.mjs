import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('gofmt -w internal/handleraudit', `cp "$sustain/maintenance.go.txt" internal/handleraudit/maintenance.go
cp "$sustain/maintenance_test.go.txt" internal/handleraudit/maintenance_test.go
node "$sustain/overlay.mjs" internal/handleraudit/handler_test.go
gofmt -w internal/handleraudit`);
one("TestSealLaneCapacityAndQuiet|TestReady.*|TestHandlerAuditTrace/^burst$/^415091$", "TestStagedCleanupRespectsSeal|TestSealLaneCapacityAndQuiet|TestReady.*|TestHandlerAuditTrace/^burst$/^669241$");
writeFileSync(out,s,{flag:'wx'});
