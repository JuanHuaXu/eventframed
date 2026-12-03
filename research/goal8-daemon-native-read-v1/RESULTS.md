# Pinned native search serves novel queries, but does not fix the historical tail

Eight 24-second waves crossed pinned view off/on with aligned and shifted
traffic, using two fresh seeds of the existing synthetic generator. Both
arms used 960 prefilled rows, 40 Captures/s, 100 live Recalls/s, 12 historical
reads/s, in-window checkpoint publication, rotations and background audits
with earlier-cutoff reservation. The query mix was half repeated and half
distinct. Only the attested run is scored; see [setup](SETUP.md).

| Seed | Clock | Historical p99 ms, off / on | Historical misses of 288, off / on | Timely audits, off / on | Restart ms, off / on |
| --- | --- | ---: | ---: | ---: | ---: |
| 60421837 | Aligned | 37.62 / 51.02 | 71 / 76 | 99 / 99 | 76.84 / 74.54 |
| 60421837 | Shifted | 22.72 / 21.82 | 5 / 4 | 119 / 116 | 74.20 / 76.41 |
| 90270184 | Shifted | 22.94 / 21.51 | 7 / 6 | 114 / 115 | 68.76 / 65.88 |
| 90270184 | Aligned | 38.63 / 48.19 | 70 / 72 | 99 / 99 | 70.50 / 67.39 |

All 1,152 enabled historical offers used the pinned path, including all
576 distinct-query offers. Each wave built one view of 720 eligible rows,
retaining about 1.41 MB of charged bytes per daemon. That is not an RSS
measurement. The cold build took 14.71--16.91 ms inside the serving window.
Historical misses rose from 153 to 158 overall; for the distinct queries,
they rose from 55 to 56 of 576. The shifted tail improved in both pairs,
but only one cleared the 5% relative threshold. Both aligned tails regressed.
Background one-second completions were 431 versus 429. Every restart,
Capture, and live Recall met 100 ms, and none of the candidate waves met
the all-offers historical 20 ms target. These untraced runs do not attribute
the remaining delay to a specific fence.

All 7,680 acknowledged Captures replayed exactly, returned receipts reopened,
and all 384 inherited native oracle checks matched. The still-pinned serving
view and reopened view passed an additional 96 ordered comparisons against
native results and matched the current graph/snapshot. Future-only Capture
reused the view with a fresh epoch; backfill, retirement, and interrupted
checkpoint checks also passed.

The separate race-instrumented retirement control held an old native lease
across a cutoff-visible Capture. The writer completed, the old root remained
readable but could not serve another request, and its charged bytes dropped
only after release. The rebuilt view included the backfill. The control also
rejected a changed vector and a changed ID while the ordinal was unchanged.
This is one directed lifetime test, not a race-build throughput result.

**Decision:** retain the pinned retrieval and lifetime controls as a
component result, not a serving baseline. Profile decision and receipt
waiting separately as described in [next steps](NEXT.md). No production,
release defaults, or GitHub changes.

Re-score with `node score.mjs | diff -u summary.json -` and test the scorer
with `node --test schedule.test.mjs`. Replay with `sh run.sh EMPTY_DIR REPO`.
Replay the directed race control with `sh run.sh EMPTY_DIR REPO lease-control`.
