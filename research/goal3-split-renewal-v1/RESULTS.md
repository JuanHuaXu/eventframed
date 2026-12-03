# Fresh evidence can restore contrast, but rarely at this budget

The 6,144 original trajectories shared split authority across
all renewal arms. The final timing-free rerun was byte-identical.
Adding the fixed-end comparator did not change previous outcomes.
No original split, remerge, group ledger, or spending rule changed.

| Original authorizer | Pairs per block | Anytime positive renewals | Fixed-end positive renewals |
| --- | ---: | ---: | ---: |
| Incumbent | 12 | 16 / 1,124 | 38 / 1,124 |
| Incumbent | 24 | 263 / 1,124 | 342 / 1,124 |
| Funded prefix | 12 | 14 / 1,154 | 37 / 1,154 |
| Funded prefix | 24 | 284 / 1,154 | 386 / 1,154 |

This table counts positive persistent-regime blocks. With
recurrence at 24 pairs, positive renewals were 137/562 and
148/577 anytime versus 184/562 and 203/577 fixed-end. Neither
evidence rule granted a negative block in the sampled converge,
reverse or recur cases. This is synthetic evidence under the
stated law, not evidence that a real verifier satisfies the null.

At 24 pairs, mean persistent post-320 Brier gain versus pooled
was .000221/.000193 anytime and .000237/.000220 fixed-end
(incumbent/funded). Only the fixed-end rule crossed .001 in a
cell, once per authorizer. Despite granting more recurring
blocks, waiting until the fixed end retained less recurring
Brier gain (.000073/.000065 versus .000087/.000076 anytime).
Unchecked renewal at that budget caused .002317/.001968 reversal
excess; both evidence rules avoided the sampled harm.

An eligible 24-pair block costs 96 modeled units, up to 192
additional units over the original 256. This does not price
actual verification or establish a gain at matched total cost
against an optimized evidence-acquisition alternative.

**Decision:** keep scoped renewal as a conditional mechanism,
not a default. Do not increase modeled pair budgets again
without a real cost comparison. Report anytime and fixed-end
assumptions separately; higher fixed-end grant counts did not
imply better recovery under recurrence. No baseline move.

Run `node --test renewal.test.mjs` and `node run.mjs`.
The complete scores and exact repeat checksums are archived.
