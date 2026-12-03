# Delivery speed and time to use a split are separate limits

Two deterministic runs on 13,824 fresh paired synthetic trajectories
were byte-identical. Every route purchased the same 64 pairs
and left the same absent receipt absent. Correct split counts
require authorization at or after the change in the right direction.
Forecast thresholds are over 24 alternative cells per authorizer.

| Authorizer / delivery | Correct splits by 256 / 512 | Cells clearing Brier gain .001 through 256 / 512 |
| --- | ---: | ---: |
| Incumbent, normal | 662 / 810 | 2 / 8 |
| Incumbent, one-in-four reservation | 672 / 810 | 2 / 8 |
| Incumbent, all finite pairs within 4 ticks | 768 / 810 | 4 / 8 |
| Incumbent, all finite pairs within 1 tick | 810 / 810 | 4 / 8 |
| Funded prefix, normal | 555 / 858 | 0 / 8 |
| Funded prefix, one-in-four reservation | 582 / 858 | 0 / 8 |
| Funded prefix, all finite pairs within 4 ticks | 790 / 876 | 0 / 8 |
| Funded prefix, all finite pairs within 1 tick | 876 / 876 | 0 / 8 |

Expediting mostly changed when splits could fire, not how many
the incumbents eventually found. Under permanent nonreturn, the
one-tick funded route authorized 248 correct splits by 256 versus
89 on normal delivery, yet neither met any downstream Brier
gate even at 512. The ordinary and temporarily blocked cells
accounted for the eight extended-window passes. All routes
recorded zero sampled null alerts. This is not a calibration or
familywise guarantee.

**Decision:** keep the distinction between authorization latency
and remaining forecast window, not a new detector default.
Retire fixed expedite reservation as a short-window rescue
here. The extended benefit assumes the regime persists without
new verification purchases; a realistic follow-up must test
reversals or recurring shifts and price actual expedite work.
No baseline, authority, or production changes.

Run `node --test timing.test.mjs` and `node run.mjs`.
The archived results include every seed and matched outcome.
