# Refitting the children did not rescue late split authorization

The 13,824 paired synthetic trajectories preserve the same
256 modeled review units, authorization tick, signed split,
and pre-split prediction for each authorizer. Repeat scores
were identical apart from timing. No stationary or common
shift trajectory split on these seeds, so the new fits were
bit-identical there; this is not an empirical family guarantee.

| Child fit | Best gain vs pooled, incumbent | Best gain vs pooled, funded prefix |
| --- | ---: | ---: |
| Ordered reference | .001019 | .000625 |
| Arrival-weighted | .000952 | .000607 |
| Origin-weighted | .000932 | .000601 |
| Origin-weighted and direction-constrained | .000932 | .000601 |

The existing .001 downstream gate passed in one incumbent
reference cell and no revised cells. More recent released
labels helped the two early-down funded nonreturn cells
(ordered .000008/.000020, origin .000076/.000125) but
did not materially close the gap. The direction clamp did
not change the best results.

Split authorization covered at most 4.48% of mean post-change
issues per alternative cell for the incumbent and 2.85%
for funded prefix. Even a hindsight constant offset at the
same authorizations and same midpoint reached .001 in only
3 of 24 incumbent alternative cells and 0 of 24 funded cells.
That calculation uses scorer outcomes and is not deployable.
It bounds the constant-offset class, not arbitrary curves.

**Decision:** retire origin-age reweighting as the downstream
rescue for this fixture. Keep split timing and scope unchanged;
prioritize justified earlier evidence or longer operating
horizons rather than another child-fitting knob. No baseline,
authority, or production change.

Run `node --test children.test.mjs`, `node run.mjs`, and
`node ceiling.mjs results.json`. Full matched scores, timing
repeat, and hindsight diagnostic are archived.
