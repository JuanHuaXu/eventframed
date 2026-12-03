# Buying distinct roots helps only if provenance is cheap enough

The two runs over 55,296 synthetic candidate streams matched
exactly apart from timing. All arms used a 96-unit ceiling and
deduplicated the forecast evidence by verified root. The
unit checks confirmed that paid duplicates add no evidence,
unknown manifests are skipped, and mismatched proofs fail.

| Strong shift, manifest coverage 100% | Distinct pairs, FIFO / free / one-unit | Renewal rate, FIFO / free / one-unit |
| --- | ---: | ---: |
| All roots fresh | 24.00 / 24.00 / 19.00 | 17.43% / 17.43% / 8.20% |
| Half offers nominate fresh roots | 12.46 / 24.00 / 15.74 | 1.32% / 17.82% / 3.37% |
| A quarter nominate fresh roots | 6.77 / 22.69 / 12.03 | 0.00% / 15.53% / 0.68% |

With half-new roots and 50% manifest coverage, the one-unit
resolver no longer beat FIFO (1.07% versus 1.17%). At a
two-unit lookup price, the representative full-coverage
half-new case reached only .68%, also below FIFO. No cell
recorded a sampled null grant. This does not prove null
control for guessed or misleading manifests.

The maximum cell mean policy time over both runs was
1.87 microseconds, excluding fixture generation and any real
lookup, verifier, storage, or transport. In a simplified
rate comparison, if a fraction f of FIFO purchases yields a
distinct root and a fraction v of paid lookups yields a
purchasable distinct root, a lookup priced c improves cost per
root only when 4+c/v is below 4/f. This is a diagnostic rate
comparison, not an online decision guarantee; finite horizons
and late confirmations still matter.

**Decision:** KEEP preflight deduplication for independently
available, cheap lineage metadata on repeated streams. Do not
default to a paid resolver. Measure actual costs and provenance
coverage before building that route; no replacement baseline,
renewal authority, or production change.

Run `node --test acquire.test.mjs` and `node run.mjs`.
Both timing runs and the unit output are archived.
