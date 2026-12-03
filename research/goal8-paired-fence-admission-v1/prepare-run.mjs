import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
const from='gofmt -w internal/journalgen';
assert.equal(s.split(from).length,2);
s=s.replace(from,`cp "$fences/admission.go.txt" "$st/research_fences_darwin.go"
cp "$fences/admission_test.go.txt" "$st/research_fences_darwin_test.go"
node "$fences/overlay.mjs" internal/journalgen/journal.go internal/handleraudit/handler_test.go
gofmt -w internal/journalgen`);
s=s.replaceAll('ProofRetainsOfferBoundary|VerifiedImportBounds)$','ProofRetainsOfferBoundary|VerifiedImportBounds|JointFenceRetryReleasesOuter)$');
writeFileSync(out,s,{flag:'wx'});
