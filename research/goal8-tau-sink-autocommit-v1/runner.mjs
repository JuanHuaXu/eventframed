import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file=process.argv[2];
let src=readFileSync(file,'utf8');
const marker='node "$here/prepare.mjs"';
assert.equal(src.split(marker).length,2);
src=src.replace(marker,()=>`sed 's/0xcfa0b34d/0xec878100/' "$here/prepare.mjs" > "$here/sink-seed.mjs"
node "$here/sink-seed.mjs"
node "$EF_SINK_SOURCE/prepare.mjs"
cp "$EF_SINK_SOURCE/ack.go.txt" completionlab/ack_lab.go
cp "$EF_SINK_SOURCE/ack_test.go.txt" completionlab/ack_lab_test.go`);
src=src.replaceAll('TestTauForecastLoadedV2','TestTauSink');
src=src.replace('go test -race -v -count=1',()=>`go test -race -v -count=1 -run '^Test(GuardedAutocommitReplay|FastAckAcrossObserverDeath|DurableAckAcrossObserverDeath|ReplayFromTwoOpenLedgers)$' ./completionlab > "$out/cuts.txt"
go test -race -v -count=1`);
writeFileSync(file,src);
