import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const file=process.argv[2];
let src=readFileSync(file,'utf8');
const point='gofmt -w label_test.go mix.go mix_test.go';
assert.equal(src.split(point).length,2);
src=src.replace(point,()=>`node "$EF_FENCE_SOURCE/prepare.mjs"
cp "$EF_FENCE_SOURCE/fence_test.go.txt" fence_test.go
gofmt -w label_test.go mix.go mix_test.go fence_test.go`);
src=src.replace('ReleasedLabelControls|DelayedMixControls','ReleasedLabelControls|DelayedMixControls|CarryFence')
  .replace('TestDelayedMixStudy','TestDelayedFenceStudy');
writeFileSync(file,src);
