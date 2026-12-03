# A valid cutoff witness does not preserve the decision epoch

The store's receipt check allows a Capture after the cutoff to advance the
runtime version without invalidating the fixed-cutoff historical search.
That same Capture increments `EvidenceEpoch`. The service seeds audit
selection with this epoch, and matches posterior/certificate epochs against
it. Therefore validating the old search witness cannot justify reusing the
whole old graph/snapshot bundle as the current decision context.

`epoch_test.go` uses the current receipt predicate and Bayesian selection
function directly. A future-only Capture changes neither the 64 nominated
fixture IDs nor their cutoff availability; it leaves the old witness valid.
Using the old instead of the current epoch changes 30 of 64 audit decisions.
This is a deterministic counterexample, not an estimate of how often real
requests would change. It also means the timed worker results cannot be
interpreted as a cost-only comparison under identical audit selection.

The candidate does not change the receipt guard. Its tests do not establish
fresh Bayesian decision or full packet parity. This discrepancy blocks even
a candidate that passes all relative performance comparisons.
