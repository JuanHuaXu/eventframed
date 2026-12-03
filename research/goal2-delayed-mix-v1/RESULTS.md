# Carrying released labels improves recovery but worsens reversal harm

All arms bought 32 labels on each 512-issue trajectory. The four
jitter arms shared the same request slots and releases. The static
and adaptive mixes differed only in how they weighted the recent
and carry experts. The adaptive mix scored saved forecasts when
their requested labels arrived, never using an outcome before
release. This is a synthetic evaluation, not a measured receipt
provider or an online agent.

| Receipt cell | Jitter latest forward recovery | Carry forward recovery | Adaptive forward recovery |
| --- | ---: | ---: | ---: |
| Clean, two ticks | 63.1–65.5% | 78.4–82.2% | 68.8–71.9% |
| Clean, eight ticks | 37.7–39.8% | 73.0–77.3% | 51.1–54.3% |
| Noisy/missing, two ticks | 41.4–43.3% | 65.4–68.5% | 49.9–52.5% |
| Outcome-selected missing, eight ticks | 18.4–19.1% | 45.6–47.8% | 27.7–29.1% |

Ranges span the four proxy channels. Recovery is the fraction
of the mature reference's Brier gain, not classification accuracy.
Clean eight-tick carry shows that changing temporal coverage
can beat the earlier sign-and-age dose-family bound without
raising the magnitude cap. It did not solve reversal harm:
the down-harm upper endpoints were 0.0001025–0.0001493, above
0.0001 in every channel in that cell. The adaptive mix cleared
that harm endpoint in those four cells but failed forward recovery
there. No arm passed the full screen in any cell.

The static and adaptive mixtures gained forward recovery versus
jitter latest, but their improvement over block start was smaller.
Block-start latest reached 71.1–74.5% with clean two-tick labels;
randomizing the request phase to support prequential weighting
also reduced the short-delay latest comparator's useful coverage.
Do not credit the full gain over jitter latest as a baseline win.

The scorer checked 32,768 paired trajectory/scenario records.
Race tests verified exact acquisition, release boundaries,
future-label mutation, expiration and nonreturn. Adaptive forward
policy work averaged roughly 3.5–4.5 microseconds per 512 issues
across cells, excluding primary proxy processing, acquisition and
serving. Harm intervals are paired fixed-look diagnostics, not
simultaneous confidence guarantees.

**Decision:** keep long-window carry as recovery feedstock, not a
serving choice. Retire this fixed-share setting and do not simply
increase the carry weight: it trades missing fast evidence for
stale evidence after reversal. The next rescue needs a separately
released validity or change signal, or a testable carry truncation
rule that maintains the clean-eight recovery while reducing
reversal harm. No baseline or production change.

Run `node score.mjs` to verify the archived traces.
`sh run.sh FRESH_OUTPUT_DIR EVENTFRAMED_REPO` reconstructs the
pinned Go harness, runs the controls, and removes its private cache.
