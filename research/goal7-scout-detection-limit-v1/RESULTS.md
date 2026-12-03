# Four paid scouts cannot reliably detect a silent coverage shift

With the current low-duty-cycle schedule, a midpoint shift leaves
two periodic disagreement scouts. Under an independent 75% return
null, two nonreturns have probability 6.25%, so no deterministic
5% test can alarm on those two observations alone. Under a simpler
known-change model and actual 20% return, even the most powerful
size-5% randomized two-sample test reaches only 51.2% power.
Randomization at that boundary is an optimistic comparison, not
a proposed operational alert.

For a 0.91 to 0.20 return-rate shift at episode six, exact independent
path enumeration gave:

| Paid scout cap | Periodic detects after shift | Advance scouts after a miss |
| --- | ---: | ---: |
| 4 | 0.52% | 0.00% |
| 6 | 5.11% | 0.43% |
| 8 | 42.26% | 29.30% |

At cap four, the burst policy had no postshift observation at all
on 17.19% of paths. It can spend the same budget sooner without
adding information about the later change. The exact stationary
boundary-model alarm probabilities for both policies were 0.39%,
1.12% and 1.60% at caps four, six and eight.

For each active start, the multiplicative factor on a return is
`q/p0` and on a nonreturn is `(1-q)/(1-p0)`, with `q < p0`.
Its conditional mean is one at return probability `p0` and
decreases as that probability rises. If the null bound holds
conditionally for each predictable paid scout, starting at
prespecified scout positions and averaging the resulting
nonnegative processes preserves the conditional mean bound.
Stopping the mixture at its first crossing and using Markov's
inequality bounds the alarm probability by 1/20. The exact power
table, in contrast, assumes independent returns at the stated
rates. A null calibrated on unselected source traffic does not
give a bound on selective scouts by itself.

**Decision:** retain the capacity test and the observable epoch
reset. Retire the four-request burst as a silent-shift rescue.
To qualify an automatic reset, either acquire more separately
priced postshift observations or use a trustworthy source change
signal. Neither missingness nor a coverage alert can refute a
claim. No baseline move or field-utility result.

Run `node --test power.test.mjs` and `node run.mjs`. The
public CTC/SDSC workload audit remains a separate, frozen
experiment pending acquisition.
