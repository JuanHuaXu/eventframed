# Earlier receipts help the baseline too

The same 2,048 unique streams were run on four routes
(128 cells total). The timing repeat matched all non-timing
results. All routes kept the selected issue-ID set unchanged.
The reservation spent 15 attempts per stream, accelerating
10.5-11.0 retained receipts on average across forward families.
The high-cost diagnostic spent 120 and accelerated 85.7-87.5.

| Route | Early receipts on abrupt forward streams | Cap recovery passes, all forward cells | Interaction recovery passes |
| --- | ---: | ---: | ---: |
| Late | 12.40 | 0/8 | 0/8 |
| One reservation per eight slots | 12.91 | 0/8 | 0/8 |
| Original selective timetable | 15.45 | 1/8 | 0/8 |
| All attempts | 16.72 | 2/8 | 1/8 |

The reservation improved the fixed-cap policy's absolute early
Brier by .00149-.00150 on abrupt streams compared with running
that same policy on the late route. Pair improved .00068-.00165,
leaving within-route challenger gains of .00202 and -.00029.
All attempts improved absolute capped early Brier by
.01506-.01692, but pair itself gained .00903-.01314. Within-route
cap gain met the early threshold only on the two abrupt cells.
The unchanged gated families did not reach the required recovery,
even on the high-cost route. Both challengers met replay cost and
non-forward harm limits on these seeds; attempt costs are separate
and were not priced in wall time or dollars.

**Decision:** keep evidence timeliness as a measured lever,
not as a challenger or serving baseline change. Retire
unconditional reservation as a route to broad recovery: it
has measurable value but passed no recovery cell. Future
expediting should require real measured costs and a reason to
prioritize one offered slot over another, without knowledge
of whether an outcome will arrive.

Run `node --test routes.test.mjs`, `node run.mjs`, and
`node score.mjs first.json second.json` here. Both timing
runs and their summary are archived.
