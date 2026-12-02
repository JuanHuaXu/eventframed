# Batched witness reads preserve outcomes but do not rescue allocation

Point and batch matched all **23,040** method/prefix/draw comparisons
in each timing run, including abstentions, refutations and the
order and value of emitted corrections. The unit tests also
covered zero-valued records, expired/future/missing authority,
duplicate requested scopes and the size bound. Fixed-count outcomes
were identical across runs. No tested arm emitted a wrong or
unauthorized correction or refuted an assertion in the null.

At 16 scopes, the median of per-stream batch/point timing ratios
for the lanes was 0.962-0.982 across the non-null lease/regime
cells and both runs (1.8-3.8% less time). No lanes stream met the
predeclared 10% speed screen. In the other three selectors, only
one stream per run reached 10%, in different cells. Timing
includes grouping, ranking, JSON, local SQLite and adjudication;
we did not isolate a subphase or model provider/annotator costs.

The partial-lease hidden cell showed the narrowest positive
tradeoff. At the old point-query uncertainty budget, the batch
lanes afforded 15.5 lookups on average versus 12.5 and 12.0
using points, and beat both controls in 6/8 streams on both
runs. At the new batch uncertainty budget, it beat both in
0/8 and 2/8. No other non-null cell passed even at the old
budget; visible-dissent retention failed. These timing repeats
reuse the same synthetic seeds, not independent new outcomes.

**Decision:** keep bounded batched authority as an exact
transport component, not a new selector or baseline. Retire
local SQL packaging as a standalone rescue for this reservation.
The next economically meaningful test would price shared upstream
preparation or a different authority path with the same costs
charged to all controls, and require an independently predictive
signal before changing the selection rule. No production,
agent utility, or independent observer coverage established.

Run `node --test transport.test.mjs` and `node run.mjs` (Node
with `node:sqlite`). The archived summaries retain both runs.
