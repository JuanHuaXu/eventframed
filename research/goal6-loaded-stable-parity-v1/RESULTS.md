# Loaded parity improves, but ID-only ties lose relevant targets

Each ordinary arm offered 384 audits, 160 Captures and 400 Recalls.
Every ordinary Capture and Recall met 100 ms. Every arm eventually
applied 382 audits, with the two never-returning heads excluded only
from the eventual-recovery count, not the deadline denominator.

| Ordinary configuration | Native audits timely | SQLite audits timely | Native packed targets | SQLite packed targets |
| --- | ---: | ---: | ---: | ---: |
| Stock ordering | 152/384 | 224/384 | 340/400 | 340/400 |
| Stable ID ties | 152/384 | 224/384 | 304/400 | 304/400 |

With stock ordering, SQLite lost seven Native target hits and gained
seven on other requests. At matched state, packed IDs were equal on
91/375 pairs, with seven losses and six gains. With stable ties, every
one of the 372 matched-state pairs had identical ordered packed IDs,
and neither arm lost an individual target relative to the other.
All 400 paired ordinary stable responses also matched ordered IDs
without conditioning on observed state.
Matching means the same historical cutoff, full numeric Snapshot, and
ordered applied-audit identity digest. This is not a claim of identical
wall-time evidence or all stored state, and unmatched offers still count.

Stable SQLite passed the paired component guard versus stable Native,
but only one of two ready-source waves met the joint gate (88/96 and
96/96 timely). Its ready total was 184/192 versus stock SQLite's
192/192. The timing schedule was repeated, not a counterfactual
replay of the same lock ownership. Neither delayed-source arm met the
unchanged absolute gate. Stable ordering also reduced packed target
hits by 36/400 per backend versus stock. Both indexes remained exact
at the separate post-reopen cosine probes. Thus reproducible
ordering does not imply relevance or promotion.

Race stress produced zero timely audits in all four arms. The
stable Native and SQLite arms met 339/400 and 394/400 Recall deadlines
respectively, and agreed on all 400 packed ID lists, including all
127 matched-state pairs. Receipt binding, replay and authentication
checks passed in both builds and modes. Race timings are not release
estimates.

**Decision:** retain stable ordering as a diagnostic and final
tie policy, not an ID-only selection rescue. The next candidate should
prioritize declared, as-of relevance evidence at the tied boundary,
then use ID only as the final deterministic choice. Instrument where
the two consistently missing query targets leave the pipeline before
changing the frontier. Charge any extra candidates and compute under
the same gates, and verify on fresh fixtures.

Run `bash run.sh FRESH_OUTPUT_DIR`, score each mode directory with
`node score.mjs MODE_LOG_DIRECTORY`, and join mode summaries with
`node compare-modes.mjs .`. Bundled gzip logs reproduce the scores.
