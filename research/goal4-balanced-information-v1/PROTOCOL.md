# Centered challenger with balanced receipt information

Prior centered parity used half the difference of separately
regularized bin means. Under imbalanced delivery, a common
residual intercept can then leak into the parity signal. Replace
only the coefficient by jointly centering the two receipt bins:
use half the difference of weighted means with shrinkage
I/(I+4), where I=4*nPlus*nMinus/(nPlus+nMinus) and both bin
weights decay exactly as before. Keep the existing .65 step,
coefficient and symmetric forecast caps, lead threshold,
recent-loss veto and released-label path. No signal when either
bin is empty. These are weighted moments, not independent
sample counts or an error-control guarantee.

Compare known pair, hard scout, centered and centered+veto
references against the two new arms on 128 fresh seeds per
generator/world/receipt cell. Use the exact inherited 20-cell
fixture and same purchased and released labels across arms.
Require the existing early >= .003 and late >= .005 forward
Brier gains, at least half hard-scout late benefit in each
forward cell, mean excess <= .005 in all other early/late
cells, median time <=4x pair and nominal numeric state <=16 KiB.
Early means the first 96 issues after the hidden change. The
learner does not see the change point; score it offline only.

Test common-offset invariance, sign and balance, predictor
boundary, unavailable-label masking, equal receipt counts and
compatibility of the unchanged arms. Report prequential scores
and measured replay cost, not service or acquisition cost.
No method changes after seeing outcomes; no baseline change
on a partial pass and no real-agent inference.
