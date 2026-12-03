# Cut receipt isolation reduced misses but did not close the serving gate

Eight 24-second waves compared the ordinary receipt fence with a cut-specific
guard on the same attested pinned view. Both policies used two fresh seeds of
the same generator, 960 prefilled rows, 40 Captures/s, 100 live Recalls/s,
12 historical reads/s, scheduled checkpoint publication, journal-only
rotation and background audits with earlier-cutoff reservation. All timed
arms were uninstrumented. The cut route did not alter decision binding.

| Seed | Clock | Historical p99 ms, ordinary / cut | Historical misses of 288, ordinary / cut | Capture p99 ms, ordinary / cut | Timely audits, ordinary / cut | Restart ms, ordinary / cut | Relative joint gate |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 39140359 | Aligned | 49.57 / 45.01 | 74 / 63 | 28.19 / 29.00 | 99 / 99 | 74.51 / 76.04 | Pass |
| 39140359 | Shifted | 24.29 / 20.65 | 6 / 3 | 19.05 / 19.90 | 117 / 117 | 75.07 / 74.16 | Pass |
| 83374757 | Shifted | 22.10 / 22.67 | 7 / 5 | 20.44 / 21.51 | 115 / 116 | 75.70 / 77.12 | Fail |
| 83374757 | Aligned | 53.75 / 51.81 | 72 / 68 | 26.74 / 26.85 | 99 / 99 | 75.23 / 74.37 | Fail |

Historical misses fell in all four pairs and from 159 to 139 of 1,152 offers
overall (12.6% fewer misses, not a 12.6% latency improvement). Distinct-query
misses fell from 61 to 50 of 576. The second aligned p99 gain was below 5%;
the second shifted historical p99 worsened and Capture p99 exceeded the 5%
guard. Every Capture, live Recall and restart met 100 ms; no candidate wave
served every historical offer within 20 ms. One-second audit completions
were 430 versus 431. The controlled comparison shows a useful but variable
effect; this fixture does not establish an independent production gain.

All 1,152 enabled historical receipts took the cut guard and reported
success under the same synchronous journal code. There were 1,335 guard
acquisitions, including internal journal retries; do not use acquisitions
as the durable receipt count. All 7,680 acknowledged Captures replayed,
returned receipts reopened, and the 384 native and 192 extra pinned oracle
comparisons matched. Backfill, retirement, future-only decision epoch and
interrupted checkpoint controls passed.

The separate race-instrumented control exercised an actual journal commit
while the global writer was held, progress of a strictly future Capture,
backfill exclusion, rejection of the pre-backfill witness, modeled
unverified-state refusal, and durable reopen. Paired archives are not
qualified in this profile. A 378-case directed check compared direct route
eligibility with the original witness predicate across runtime versions,
graph versions, tenants and cutoff boundaries. See [authority limits](BOUNDARY.md).

**Decision:** retain cut isolation as a component candidate and do not
replace the serving comparator. Test it with a fresh decision-publication
token and an ordinary no-change arm; keep independent durability and
freshness gates. No release defaults or production changes.

Re-score with `node score.mjs | diff -u summary.json -` and verify the scorer
with `node --test schedule.test.mjs`. Replay with `sh run.sh EMPTY_DIR REPO`.
Run `sh run.sh EMPTY_DIR REPO race-control` separately from timed waves.
