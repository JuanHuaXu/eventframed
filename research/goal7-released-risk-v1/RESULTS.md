# Released cohort history did not rescue audit selection

The 96 matched streams included full and partial availability,
delayed and noisy history, reversed source risk, and null.
Both runs produced identical fixed-count outcomes. No policy
emitted an unverified or wrong correction or refuted a null
assertion. The focused tests rejected future, duplicate and
non-independent calibration receipts and exercised the
rival-support requirement.

| Regime at 16 lookups | Full: expected / risk-only / uncertainty / random / minimax | Partial: expected / risk-only / uncertainty / random / minimax |
| --- | --- | --- |
| Hidden | 15.63 / 13.38 / 8.75 / 7.29 / 13.25 | 11.75 / 10.63 / 7.13 / 6.67 / 10.88 |
| No history released by cutoff | 15.38 / 13.25 / 8.75 / 7.29 / 13.25 | 11.25 / 10.88 / 7.13 / 6.67 / 10.88 |
| Reversed | 15.25 / 9.13 / 7.75 / 7.20 / 13.13 | 10.00 / 5.88 / 7.63 / 6.38 / 10.88 |
| Visible dissent | 16.00 / 13.13 / 10.13 / 8.43 / 13.38 | 12.88 / 10.88 / 8.75 / 7.58 / 11.25 |

Values are mean distinct corrected scopes. The hidden and delayed
fixtures use identical current-scope inputs; only history release
differs. Delaying all history cost the expected-correction score
only 0.25 full-lease or 0.50 partial-lease corrections at equal
count. The favorable result largely survives with the neutral
prior, so it is stronger evidence for visible recoverability
than for historical error estimation. When cohort predictiveness
reversed, risk-only was worse than uncertainty at partial leases.

At equal measured local time, the expected-correction selector
never passed a non-null cell. It beat both controls on both
metrics in at most 1/8 streams in any cell on the first run and
0/8 on the repeat. For example, in full-lease hidden cases it
could afford 4.5 and 4.0 lookups on average, compared with random's
22.5 and 22.5. No visible-dissent cell passed retention. The
timing replay charged ingestion of the supplied receipt slice,
grouping, ranking and SQLite, but not the upstream cost of
producing independent historical receipts. Including that cost
does not make this implementation more favorable.

**Decision:** retire the full-history selector as a candidate
in this form. Keep the released-evidence tests and the observed
fixed-count value of recoverability as separate leads. A future
test can compile cheap structural recoverability without reading
cohort history on each audit, give both controls the same
prepared work, and use new fixtures. No baseline or Goal 7
completion and no actual agent or independent-observer result.

Run `node --test risk.test.mjs` and `node run.mjs` (Node with
`node:sqlite`). Both timing summaries are archived.
