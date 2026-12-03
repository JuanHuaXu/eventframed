import assert from 'node:assert/strict';

// Brier risk of a fixed convex mixture is the weighted component risk
// minus the mean weighted variance. The pointwise variance is <= width²/4.
export function fixedBlendRecoveryCeiling(bestComponentRecovery, referenceGain, width){
  assert.ok(referenceGain>0&&width>=0);
  return bestComponentRecovery+width*width/(4*referenceGain);
}
