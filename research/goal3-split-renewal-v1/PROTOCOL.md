# Fresh, bounded verification for renewing forecast contrast

Use the same 64 original purchases, two authorizers, and
64-tick freshness rule. A split never remerges in this test.
Fix two eligible renewal blocks starting at 320 and 416,
only for a split authorized by block start. Preallocate either
12 or 24 matched verifier pairs per block, at three-tick
intervals and deterministic two-tick delay. All policy
comparisons at a given size buy the identical pairs. Price the
extra pairs at four modeled units each, separate from the
original 256 base units. Their real price remains unknown.

Conditional on each verifier pair's past, under a nonpositive
mean in the original direction D, a factor 1+lambda*D*(A-B)
is nonnegative and has conditional mean at most one for each
frozen lambda in [.5,.75,1]. Average the three wealth accounts
updated on the same pairs. Crossing 100 at any release spends
at most .01 per block under that conditional null; two eligible
blocks spend at most .02 per trajectory by union bound.
This is not a cross-trajectory, population, or source-validity
certificate. The fixtures use fresh pairs with 85% shared
innovations and symmetric 2.5% independent flip rates. The
simulated law is constant within each renewal block.

Compare no new forecast weight, unconditional renewal at the
last release, and anytime evidence-based renewal at the first
qualified crossing. Each renewal restores only the prior
split forecast until 64 ticks after its triggering issue.
No fitter, split authority, or group ledger is modified.
Use fresh generators without reusing confirmation seeds.
Report conditional false grants and positive renewal power
per eligible block and post-320 Brier against the pooled twin.

After the first readout add a fixed-end sign test at size .01
on the same paired data. Conditional on the full discordance
pattern, its binomial upper tail is valid for independent
fixed-law pairs with nonpositive directional sign probability.
That is stronger than the anytime conditional-mean assumption.
Use the last scheduled release only. This is an exploratory
efficiency comparison, not a license to assume independence
on a real verifier or to run both gates on one error allocation.
