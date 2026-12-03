# Acquire distinct verifier roots before paying for repeated receipts

Offer 96 chronological candidates with fresh-root frequencies
1, .5 and .25; otherwise nominate a previous root independently
of labels. Verifications always disclose a checked canonical
ID afterward. Preflight provenance manifests expose that ID
with probability 1, .75 or .5 independently of hidden labels.
Unknown preflight offers are skipped by admission policies.
The fixture assumes true canonical IDs and an independent-root
model; it does not certify that a real provenance service can
produce such IDs or rates.

At a budget of 96 modeled units, compare FIFO verification at
four units per offer with deduplication only after paying, free
manifest lookup, and preflight resolver charges of one or two
units for every considered offer, including unknown or duplicate
offers. Preflight takes one extra tick for priced variants.
Verify only the first known candidate per root. The verifier is
blinded until spending is committed. All policies feed only
one authentic contribution per root into the same anytime .01
gate. Stop at budget exhaustion, not after a favorable outcome.

Freeze 2,048 independent seeds in each of 27 stream cells
(three frequencies, three manifest coverages and three effect
sizes 0/.12/.25). Measure number of independent receipts, modeled
spend, grants, and delay censored at the end of the stream.
Compare all offers at the same budget but not necessarily with
the same number of purchased receipts. Do not present modeled
lookup charges as measured API latency or real sourcing cost.
