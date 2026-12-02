# Balanced receipt information improves the centered challenger, not enough

The matched replay used 2,560 fresh streams from the inherited
synthetic families. All arms saw the same released labels.
The new estimator removed common residual offsets in the unit
tests, preserved the unchanged forecasts bit for bit, and was
unchanged by mutations of labels not delivered by the cutoff.

| Forward generator / receipts | Guarded balanced early Brier gain vs pair | Gain vs guarded centered | Guarded balanced late gain vs pair |
| --- | ---: | ---: | ---: |
| Independent / ordinary | .000742 | .000126 | .024152 |
| Independent / selected | .000998 | .000180 | .018728 |
| Persistent / ordinary | .001309 | .000227 | .024912 |
| Persistent / selected | .000808 | .000124 | .018390 |

The guarded candidate improved the centered reference's 96-issue
gain in all four forward cells; pointwise paired normal intervals
excluded zero. This is exploratory, not simultaneous inference.
None met the early .003 target. The first 32 issues did not
consistently improve on the pair reference. Late effect exceeded
.005 in all forward cells, but retained only 36.4-43.7% of the
hard scout's benefit, short of 50%. The unguarded candidate had
up to .006974 excess early Brier on reversal, breaching .005.
The guarded candidate stayed within the harm gate; its worst
early excess was .004763. Both used 8,705 nominal numeric bytes
and roughly 1.43-1.54x pair median replay time.

**Decision:** retain the guarded balanced estimator as a
same-label sample-efficiency improvement, not a new baseline.
No global increase in gain: the unguarded reversal failure is
part of the result. Next distinguish late activation after
receipts arrive from underpowered coefficient estimates, rather
than treating the 96-issue gain as a fast-recovery pass. These
are synthetic replay costs, not label acquisition or serving,
and do not establish real-agent utility.

Run `node --test balance.test.mjs` and `node run.mjs`.
The archived gzip contains every stream, its scores and timings.
