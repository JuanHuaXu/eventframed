# A protected consensus lane loses its edge when charged local time

The label-free witness lease and lineage collapse were common to
all four methods. In both runs, no arm emitted a wrong or
unauthorized correction; the null generated no refutations.
The focused unit checks covered future inputs, cutoff equality,
same-lineage deduplication, missing authority and duplicate spend.
This is synthetic SQLite authority, not independent human labels.

At exactly 16 scope lookups in the hidden-consensus regime, the
combined lane corrected **14.90** scopes on average with full leases
and **12.39** with partial leases. Random corrected 9.68 and 8.58;
uncertainty 8.75 and 7.13; pure minimax 14.88 and 11.38. All
equal-count outcomes matched across repeats. The signal does not
depend on choosing a timing prefix after inspecting corrections.

At the common measured budget (roughly 22-34 microseconds per
batch in the first run), the equal-count advantage over both
controls did not survive consistently. Mean corrected scopes on
the first timing run:

| Regime | Full leases: lanes / random / uncertainty / minimax | Partial leases: lanes / random / uncertainty / minimax |
| --- | --- | --- |
| Mixed | 9.59 / 13.69 / 12.13 / 14.88 | 9.34 / 10.14 / 9.63 / 12.38 |
| Hidden | 10.89 / 14.28 / 8.75 / 13.13 | 10.83 / 10.69 / 7.25 / 10.50 |
| Dissent | 10.52 / 11.53 / 12.00 / 14.50 | 8.65 / 8.45 / 10.13 / 12.38 |
| Reversed lineage | 9.67 / 11.94 / 12.50 / 14.38 | 8.41 / 8.97 / 10.63 / 12.63 |

In the hidden cell, the lanes afforded 11.5/13.5 lookups on
average versus random's 24/20 (full/partial); in the timing repeat
it afforded 12/12.5 versus 24/19.5. It beat both random and
uncertainty on refutations and corrected scopes in at most 4/8
streams in any non-null cell on the first run and at most 2/8 on
the repeat. Neither cleared the 6/8 gate. Visible-dissent
retention also failed. The repeat measures timing variability
on the same eight seeds, not independent statistical evidence.

**Decision:** retire this fixed reservation as a serving candidate.
Keep exact, as-of witness accounting and the equal-lookups
hidden-error component, not a stronger lineage-risk rule. A next
allocation test needs an independently predictive as-of selection
signal or a different verification cost structure; optimizing
this fixed fraction on these seeds would not close the gap.
No baseline move and no deployed or agent-utility claim.

Run `node --test lanes.test.mjs` and `node run.mjs` (Node with
`node:sqlite`). `summary.json` and `repeat.json` keep the two runs.
