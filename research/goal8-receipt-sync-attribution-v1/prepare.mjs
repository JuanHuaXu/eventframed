import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const [mode,src,out]=process.argv.slice(2);
let s=readFileSync(src,'utf8');
function one(a,b) {
  assert.equal(s.split(a).length,2,a);
  s=s.replace(a,()=>b);
}
if(mode==='outer'){
  one('"$(git -C "$(dirname "$0")" rev-parse HEAD)"','9cf3fa5582c8a3e5cb489966d7beab724804d6ba');
  one('sh "$prep/$prior/fresh.sh" "$out" "$repo"',`node "$probe/prepare.mjs" inner "$prep/$prior/fresh.sh" "$prep/$prior/sync.sh"
sh "$prep/$prior/sync.sh" "$out" "$repo"`);
}else{
  assert.equal(mode,'inner');
  one('gofmt -w internal/journalgen',`cp -R "$modcache/modernc.org/sqlite@v1.57.0" ./sqlite
cp -R "$modcache/modernc.org/libc@v1.74.4" ./libc
chmod -R u+w ./sqlite ./libc
node "$probe/probe.mjs" internal/journalgen/journal.go "$st/research_foreground_trace.go" "$st/store.go" internal/handleraudit/handler_test.go "$st/research_initial_darwin_test.go"
gofmt -w internal/journalgen sqlite/research_sync_darwin.go libc/research_sync_darwin.go`);
  one('go mod edit -replace=github.com/xDarkicex/libravdb=./libra',
      'go mod edit -replace=github.com/xDarkicex/libravdb=./libra -replace=modernc.org/sqlite=./sqlite -replace=modernc.org/libc=./libc');
  one('TestHandlerAuditTrace/^burst$/^807317$','TestHandlerAuditTrace/^burst$/^256019$');
}
writeFileSync(out,s,{flag:'wx'});
