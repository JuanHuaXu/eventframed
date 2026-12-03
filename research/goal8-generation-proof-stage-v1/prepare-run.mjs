import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('gofmt -w internal/journalgen',`cp "$proof/proof.go.txt" internal/journalgen/proof.go
cp "$proof/proof_test.go.txt" internal/journalgen/proof_test.go
node "$proof/overlay.mjs" internal/journalgen/journal.go "$st/research_generation_darwin.go" "$st/research_generation_darwin_test.go" internal/handleraudit/handler_test.go
gofmt -w internal/journalgen`);
s=s.replaceAll('PendingRecovery|WritesDuringPending)$','PendingRecovery|WritesDuringPending|ProofRetainsOfferBoundary|VerifiedImportBounds)$');
writeFileSync(out,s,{flag:'wx'});
