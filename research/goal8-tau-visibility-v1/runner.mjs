import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file=process.argv[2];
let src=readFileSync(file,'utf8');
const marker='node "$here/prepare.mjs"';
assert.equal(src.split(marker).length,2);
src=src.replace(marker,()=>`${marker}
node "$EF_VISIBILITY_SOURCE/prepare.mjs"`);
const boundary='set -C';
assert.equal(src.split(boundary).length,2);
src=src.replace(boundary,()=>`module="$(go list -m -f '{{.Dir}}' github.com/xDarkicex/libravdb)"
cp -R "$module" "$work/pinned-libravdb"
chmod -R u+w "$work/pinned-libravdb"
go mod edit -replace "github.com/xDarkicex/libravdb=$work/pinned-libravdb"
node "$EF_VISIBILITY_SOURCE/engine.mjs" "$work/pinned-libravdb/internal/storage/singlefile/engine.go" "$work/pinned-libravdb/libravdb/temporal.go"
set -C`);
src=src.replaceAll('TestTauForecastLoadedV2','TestTauVisibility');
writeFileSync(file,src);
