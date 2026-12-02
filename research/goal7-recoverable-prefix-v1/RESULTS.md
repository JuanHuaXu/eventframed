# Structural support improves correction yield but reduces refutation coverage

The score exactly matched twice the neutral binary rule in all
96 unit cases, including extra values and rival support. The
boundary test rejected future rivals and prevented duplicate
spend. Across 96 paired streams all fixed-count outcomes
reproduced and all tested arms emitted zero wrong or unverified
corrections. Null refutations stayed zero.

An initial fixture run coupled rival availability and rival
value, making every visible sparse rival correct by construction.
Those results were excluded. Both archived runs use independent
availability and value draws; selector rules were unchanged.

| Sparse rivals, measured budget | Corrected scopes: structural / random / uncertainty / minimax | Refuted scopes: structural / random / uncertainty / minimax |
| --- | --- | --- |
| Full, first run | 9.13 / 7.14 / 6.88 / 7.38 | 15.88 / 24.75 / 25.88 / 27.00 |
| Full, repeat | 9.13 / 7.10 / 6.88 / 7.38 | 15.88 / 25.44 / 25.88 / 28.00 |
| Partial, first run | 7.25 / 5.23 / 6.25 / 6.38 | 13.75 / 19.73 / 21.50 / 22.63 |
| Partial, repeat | 9.38 / 5.50 / 6.25 / 6.25 | 16.38 / 20.16 / 21.50 / 22.63 |

At the common fixed count of 32 maximum lookups, rare-rival
corrections averaged 15.38 vs 6.08 random and 6.88 uncertainty
under full leases; partial gave 11.00 vs 4.97 and 6.25.
After pricing all preparation and reads, the structural strategy
typically afforded about four lookups per round, versus eight
for uncertainty. Sorting was shared across the four rounds and
was not billed four times.

No non-null cell passed the joint gate. Sparse correction gain
did not make up for refutation loss. Elsewhere both outcomes
usually lost at the measured budget, including where true
authority values could not be proposed from visible rivals.
Visible-dissent retention failed. The repeats use the same
synthetic seeds and do not add independent authority outcomes.

**Decision:** keep the actionability signal for correction-specific
experiments, not as a general falsification selector. Do not
treat a greater recovery count as observing more failures.
Retire this compiled prefix as a combined-goal candidate; no
baseline move. Future allocation work needs an independently
predictive signal for *refutation*, not just ability to propose
an eligible correction, and actual external evidence/cost.

Run `node --test rank.test.mjs` and `node run.mjs` (Node with
`node:sqlite`). The archived summaries retain both valid timing runs.
