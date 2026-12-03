# The forecast recovered timer misses by spending more checks

The publisher, fixed issue rate, native result store, durable
observer and background audits stayed the same. Policies differed
only in requested check offsets. Both trained schedules used the
same 512 calibration cases per context, with an independent seed
domain from the replay. They froze before the timed and shifted
trials. Calibration favored the forecast over the tuned timer by
1.35% and 2.73% in the two contexts, below the 5% promotion margin.

| Regime | Fixed timely results / checks | Tuned timer timely results / checks | Forecast timely results / checks |
| --- | ---: | ---: | ---: |
| Stable (229 marked) | 229 / 722 | 210 / 475 | 225 / 513 |
| Hidden delay (229 marked) | 203 / 912 | 198 / 625 | 217 / 702 |

The forecast used 38 and 77 more checks than the tuned timer to
recover 15 and 19 additional results by deadline, respectively.
The numerical totals do not imply that every added check was
necessary or that the extra timely results were isolated from
serving noise. Against the stock timer the forecast used fewer
checks in both regimes, but lost four stable timely results and
did not achieve full delayed-regime correctness. The forecast
did timely-acknowledge more than stock on the delayed tape.

Both trained schedules reused the same terminal slot. The
forecast had a fourth slot in each context; the tuned timer
had three. Among delayed arms, confirmed publication by deadline
was 219 fixed, 221 tuned, and 221 forecast. A timely return is
not proof the observer checked after visibility; the gap shows
that publication delay cannot explain every acknowledgment miss.
Cost is undefined for incomplete blocks rather than scoring
the missed jobs as cheap. None of the eight ordinary blocks had
both timer controls usable under the prespecified completeness
condition, and no block passed promotion. Do not average only
the stable complete arms to claim check savings.

All 6,150 Recall offers met 100 ms across ordinary and race runs.
All 6,150 foreground receipts and 1,710 result rows reopened
exactly; all 360 admitted audits drained and no no-event outcome
was acknowledged. Timing remains synthetic, local and scoped
to a fixed load and manually constructed context bands.

**Decision:** keep the stock timer. Retain the matched calibration
control and observed deadline/check-count tradeoff. The next
viable candidate should fit or certify visibility-time envelopes
and qualify deadline feasibility before optimizing probe count.
Do not expand the deadline or refit on these test tapes.

Verify with `node score.mjs`; to reproduce, use
`sh run.sh FRESH_OUTPUT_DIR EVENTFRAMED_REPO` and score the new
directory. The runner uses and removes its own build cache.
