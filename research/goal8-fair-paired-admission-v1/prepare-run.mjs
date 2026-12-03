import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
const from='gofmt -w internal/journalgen';
assert.equal(s.split(from).length,2);
s=s.replace(from,`cp "$fair/fair.go.txt" "$st/research_fair_fence_darwin.go"
cp "$fair/fair_test.go.txt" "$st/research_fair_fence_darwin_test.go"
node "$fair/overlay.mjs" "$st/store.go" "$st/research_fences_darwin.go" "$st/research_fences_darwin_test.go" internal/handleraudit/handler_test.go
gofmt -w internal/journalgen`);
s=s.replaceAll('JointFenceRetryReleasesOuter)$','JointFenceRetryReleasesOuter|FairCorpusWriterPrecedesLateReader|FairCorpusCancellationUnqueues)$');
s=s.replaceAll('-timeout=3m','-timeout=5m');
writeFileSync(out,s,{flag:'wx'});
